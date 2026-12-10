import { createStore, del, entries, get, set } from 'idb-keyval';
import {
  IMAGE_JPEG_QUALITIES,
  IMAGE_MAX_LONG_EDGE,
  IMAGE_THUMB_MAX_LONG_EDGE,
  IMAGE_WEBP_QUALITY,
  ImagePipelineError,
  MAX_UPLOAD_BYTES,
  UPLOAD_FORMAT_HINT,
  processImage,
  type ProcessImageOptions,
} from './imagePipeline';

export {
  IMAGE_JPEG_QUALITIES,
  IMAGE_MAX_LONG_EDGE,
  IMAGE_THUMB_MAX_LONG_EDGE,
  IMAGE_WEBP_QUALITY,
  ImagePipelineError,
  MAX_UPLOAD_BYTES,
  UPLOAD_FORMAT_HINT,
  processImage,
  type ProcessImageOptions,
};

export type ImageVariantSize = 'full' | 'thumb';

export const SOFT_MEDIA_BUDGET_BYTES = 25 * 1024 * 1024;
export const MEDIA_WARNING_RATIO = 0.75;
export const STORAGE_QUOTA_ERROR_MESSAGE =
  'Storage is full. Remove unused images or export a backup, then try again.';

const MEDIA_STORE = createStore('swan-trust-media', 'images');

export interface StoredImageRecord {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  thumbBlob?: Blob;
  thumbMimeType?: string;
  thumbWidth?: number;
  thumbHeight?: number;
  thumbBytes?: number;
  originalName: string;
  createdAt: string;
}

export interface EmbeddedImagePayload {
  id: string;
  dataUrl: string;
  mimeType: string;
  width: number;
  height: number;
  thumbDataUrl?: string;
  thumbMimeType?: string;
  thumbWidth?: number;
  thumbHeight?: number;
  originalName: string;
  createdAt: string;
}

export interface MediaStorageBreakdown {
  count: number;
  fullBytes: number;
  thumbBytes: number;
  totalBytes: number;
  missingThumbsCount: number;
}

export interface ImportImagesSummary {
  importedCount: number;
  skipped: Array<{ name: string; reason: string }>;
}

export interface BackfillThumbnailsSummary {
  totalMissing: number;
  created: number;
  skipped: Array<{ name: string; reason: string }>;
}

function generateImageId(): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `img-${String(Date.now())}-${rand}`;
}

export function isQuotaExceededError(error: unknown): boolean {
  if (error instanceof ImagePipelineError && error.code === 'quota-exceeded') {
    return true;
  }
  if (error instanceof DOMException) {
    return error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  if (error instanceof Error) {
    return /quota|storage is full/i.test(error.message);
  }
  return false;
}

async function writeRecordSafely(id: string, record: StoredImageRecord): Promise<void> {
  try {
    await set(id, record, MEDIA_STORE);
  } catch (error) {
    if (isQuotaExceededError(error)) {
      throw new ImagePipelineError('quota-exceeded', STORAGE_QUOTA_ERROR_MESSAGE);
    }
    throw error;
  }
}

export function toImageErrorMessage(error: unknown): string {
  if (error instanceof ImagePipelineError) {
    return error.message;
  }
  if (isQuotaExceededError(error)) {
    return STORAGE_QUOTA_ERROR_MESSAGE;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return 'We could not process this image. Please try a different photo.';
}

export async function saveUploadedImage(
  file: File,
  options?: ProcessImageOptions,
): Promise<{
  key: string;
  record: StoredImageRecord;
}> {
  const processed = await processImage(file, options);
  const id = generateImageId();
  const record: StoredImageRecord = {
    id,
    blob: processed.full.blob,
    mimeType: processed.full.mimeType,
    width: processed.full.width,
    height: processed.full.height,
    bytes: processed.full.bytes,
    thumbBlob: processed.thumb.blob,
    thumbMimeType: processed.thumb.mimeType,
    thumbWidth: processed.thumb.width,
    thumbHeight: processed.thumb.height,
    thumbBytes: processed.thumb.bytes,
    originalName: file.name,
    createdAt: new Date().toISOString(),
  };
  await writeRecordSafely(id, record);
  return { key: `idb:${id}`, record };
}

export async function getStoredImage(id: string): Promise<StoredImageRecord | undefined> {
  return get<StoredImageRecord>(id, MEDIA_STORE);
}

export async function listStoredImages(): Promise<StoredImageRecord[]> {
  const all = await entries<string, StoredImageRecord>(MEDIA_STORE);
  return all.map(([, record]) => record).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function summarizeStoredImages(
  records: readonly StoredImageRecord[],
): MediaStorageBreakdown {
  let fullBytes = 0;
  let thumbBytes = 0;
  let missingThumbsCount = 0;

  for (const record of records) {
    fullBytes += record.bytes;
    if (record.thumbBlob) {
      thumbBytes += record.thumbBytes ?? record.thumbBlob.size;
    } else {
      missingThumbsCount += 1;
    }
  }

  return {
    count: records.length,
    fullBytes,
    thumbBytes,
    totalBytes: fullBytes + thumbBytes,
    missingThumbsCount,
  };
}

export async function getStorageUsageBreakdown(): Promise<MediaStorageBreakdown> {
  const records = await listStoredImages();
  return summarizeStoredImages(records);
}

export async function deleteStoredImage(id: string): Promise<void> {
  await del(id, MEDIA_STORE);
}

export async function backfillMissingThumbnails(
  onProgress?: (done: number, total: number) => void,
  options?: ProcessImageOptions,
): Promise<BackfillThumbnailsSummary> {
  const records = await listStoredImages();
  const missing = records.filter((rec) => !rec.thumbBlob);
  let created = 0;
  const skipped: Array<{ name: string; reason: string }> = [];

  for (let i = 0; i < missing.length; i += 1) {
    const record = missing[i];
    if (!record) continue;
    try {
      const sourceFile = new File([record.blob], record.originalName || `${record.id}.webp`, {
        type: record.mimeType || record.blob.type || 'image/webp',
      });
      const processed = await processImage(sourceFile, {
        ...options,
        bypassSizeLimit: true,
      });
      const updated: StoredImageRecord = {
        ...record,
        thumbBlob: processed.thumb.blob,
        thumbMimeType: processed.thumb.mimeType,
        thumbWidth: processed.thumb.width,
        thumbHeight: processed.thumb.height,
        thumbBytes: processed.thumb.bytes,
      };
      await writeRecordSafely(record.id, updated);
      created += 1;
    } catch (error) {
      if (isQuotaExceededError(error)) {
        throw new ImagePipelineError('quota-exceeded', STORAGE_QUOTA_ERROR_MESSAGE);
      }
      skipped.push({
        name: record.originalName || record.id,
        reason: toImageErrorMessage(error),
      });
    }
    onProgress?.(i + 1, missing.length);
  }

  return {
    totalMissing: missing.length,
    created,
    skipped,
  };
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
    const thumbBlob = item.thumbBlob;
    result[item.id] = {
      id: item.id,
      dataUrl: await blobToDataUrl(item.blob),
      mimeType: item.mimeType,
      width: item.width,
      height: item.height,
      ...(thumbBlob
        ? {
            thumbDataUrl: await blobToDataUrl(thumbBlob),
            thumbMimeType: item.thumbMimeType ?? thumbBlob.type,
            thumbWidth: item.thumbWidth,
            thumbHeight: item.thumbHeight,
          }
        : {}),
      originalName: item.originalName,
      createdAt: item.createdAt,
    };
  }
  return result;
}

function dataUrlToBlob(dataUrl: string): Blob {
  const commaIdx = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:') || commaIdx === -1) {
    throw new ImagePipelineError('invalid-type', 'Please upload a JPEG, PNG or WebP image.');
  }
  const meta = dataUrl.slice(5, commaIdx);
  const body = dataUrl.slice(commaIdx + 1);
  const mime = meta.split(';')[0] || 'application/octet-stream';
  const isBase64 = meta.includes(';base64');

  if (!isBase64) {
    const decoded = decodeURIComponent(body);
    const bytes = new TextEncoder().encode(decoded);
    return new Blob([bytes], { type: mime });
  }

  const binary = atob(body);
  const len = binary.length;
  const arr = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    arr[i] = binary.charCodeAt(i);
  }
  return new Blob([arr], { type: mime });
}

/**
 * Imports embedded images from a backup JSON through the exact same shared processImage pipeline:
 * enforces the 2 MB limit on decoded image data, compression, thumbnail creation, and metadata removal.
 */
export async function importEmbeddedImages(
  images: Record<string, EmbeddedImagePayload>,
  options?: ProcessImageOptions,
): Promise<ImportImagesSummary> {
  let importedCount = 0;
  const skipped: Array<{ name: string; reason: string }> = [];

  for (const [key, payload] of Object.entries(images)) {
    const name = payload.originalName || payload.id || key;
    try {
      const decodedBlob = dataUrlToBlob(payload.dataUrl);
      const file = new File([decodedBlob], name, {
        type: decodedBlob.type || payload.mimeType,
      });
      const processed = await processImage(file, options);
      const id = payload.id || key;
      const record: StoredImageRecord = {
        id,
        blob: processed.full.blob,
        mimeType: processed.full.mimeType,
        width: processed.full.width,
        height: processed.full.height,
        bytes: processed.full.bytes,
        thumbBlob: processed.thumb.blob,
        thumbMimeType: processed.thumb.mimeType,
        thumbWidth: processed.thumb.width,
        thumbHeight: processed.thumb.height,
        thumbBytes: processed.thumb.bytes,
        originalName: name,
        createdAt: payload.createdAt || new Date().toISOString(),
      };
      await writeRecordSafely(id, record);
      importedCount += 1;
    } catch (error) {
      if (isQuotaExceededError(error)) {
        throw new ImagePipelineError('quota-exceeded', STORAGE_QUOTA_ERROR_MESSAGE);
      }
      skipped.push({ name, reason: toImageErrorMessage(error) });
    }
  }

  return { importedCount, skipped };
}
