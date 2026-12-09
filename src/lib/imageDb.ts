import { createStore, del, entries, get, set } from 'idb-keyval';

const MEDIA_STORE = createStore('swan-trust-media', 'images');

export const IMAGE_MAX_LONG_EDGE = 1600;
export const IMAGE_WEBP_QUALITY = 0.82;
export const IMAGE_JPEG_QUALITY = 0.84;

export interface StoredImageRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  originalName: string;
  createdAt: string;
}

export interface EmbeddedImagePayload {
  id: string;
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  originalName: string;
  createdAt: string;
}

function generateImageId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `img-${String(Date.now())}-${rand}`;
}

async function decodeImageDimensions(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image file.'));
    el.src = objectUrl;
  });

  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressImageFile(file: File): Promise<{
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
}> {
  const decoded = await decodeImageDimensions(file);
  try {
    const longEdge = Math.max(decoded.width, decoded.height);
    const scale = longEdge > IMAGE_MAX_LONG_EDGE ? IMAGE_MAX_LONG_EDGE / longEdge : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not prepare canvas for image compression.');
    }
    decoded.draw(ctx, width, height);

    const webpBlob = await canvasToBlob(canvas, 'image/webp', IMAGE_WEBP_QUALITY);
    if (webpBlob && webpBlob.type === 'image/webp') {
      return { blob: webpBlob, mimeType: 'image/webp', width, height };
    }

    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', IMAGE_JPEG_QUALITY);
    if (jpegBlob) {
      return { blob: jpegBlob, mimeType: 'image/jpeg', width, height };
    }

    return { blob: file, mimeType: file.type || 'image/jpeg', width, height };
  } finally {
    decoded.cleanup();
  }
}

export async function saveUploadedImage(file: File): Promise<{
  key: string;
  record: StoredImageRecord;
}> {
  const compressed = await compressImageFile(file);
  const id = generateImageId();
  const record: StoredImageRecord = {
    id,
    blob: compressed.blob,
    mimeType: compressed.mimeType,
    width: compressed.width,
    height: compressed.height,
    bytes: compressed.blob.size,
    originalName: file.name,
    createdAt: new Date().toISOString(),
  };
  await set(id, record, MEDIA_STORE);
  return { key: `idb:${id}`, record };
}

export async function getStoredImage(id: string): Promise<StoredImageRecord | undefined> {
  return get<StoredImageRecord>(id, MEDIA_STORE);
}

export async function listStoredImages(): Promise<StoredImageRecord[]> {
  const all = await entries<string, StoredImageRecord>(MEDIA_STORE);
  return all.map(([, record]) => record).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteStoredImage(id: string): Promise<void> {
  await del(id, MEDIA_STORE);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to encode image for export.'));
    reader.readAsDataURL(blob);
  });
}

export async function exportAllStoredImages(): Promise<Record<string, EmbeddedImagePayload>> {
  const list = await listStoredImages();
  const result: Record<string, EmbeddedImagePayload> = {};
  for (const item of list) {
    result[item.id] = {
      id: item.id,
      dataUrl: await blobToDataUrl(item.blob),
      mimeType: item.mimeType,
      width: item.width,
      height: item.height,
      originalName: item.originalName,
      createdAt: item.createdAt,
    };
  }
  return result;
}

export async function importEmbeddedImages(
  images: Record<string, EmbeddedImagePayload>,
): Promise<number> {
  let count = 0;
  for (const payload of Object.values(images)) {
    const response = await fetch(payload.dataUrl);
    const blob = await response.blob();
    const record: StoredImageRecord = {
      id: payload.id,
      blob,
      mimeType: payload.mimeType,
      width: payload.width,
      height: payload.height,
      bytes: blob.size,
      originalName: payload.originalName,
      createdAt: payload.createdAt,
    };
    await set(payload.id, record, MEDIA_STORE);
    count += 1;
  }
  return count;
}
