export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
export const IMAGE_MAX_LONG_EDGE = 1600;
export const IMAGE_THUMB_MAX_LONG_EDGE = 600;
export const IMAGE_WEBP_QUALITY = 0.82;
export const IMAGE_THUMB_WEBP_QUALITY = 0.78;
export const IMAGE_JPEG_QUALITIES = [0.82, 0.75, 0.68] as const;
export const IMAGE_THUMB_JPEG_QUALITIES = [0.78, 0.68, 0.6] as const;
export const IMAGE_JPEG_TARGET_BYTES = 400 * 1024;
export const IMAGE_THUMB_TARGET_BYTES = 100 * 1024;
export const IMAGE_PROCESSING_TIMEOUT_MS = 20_000;

export type AllowedImageMime = 'image/jpeg' | 'image/png' | 'image/webp';

export type ImageErrorCode =
  'too-large' | 'invalid-type' | 'timeout' | 'quota-exceeded' | 'processing-failed';

export class ImagePipelineError extends Error {
  readonly code: ImageErrorCode;

  constructor(code: ImageErrorCode, message: string) {
    super(message);
    this.name = 'ImagePipelineError';
    this.code = code;
  }
}

export interface ImageBinaryInspection {
  detectedMime: AllowedImageMime | null;
  hasMetadata: boolean;
  exifOrientation: number;
  isRotated: boolean;
}

export interface ProcessedVariant {
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  bytes: number;
  keptOriginal: boolean;
}

export interface ProcessedImageResult {
  full: ProcessedVariant;
  thumb: ProcessedVariant;
}

export interface ProcessImageOptions {
  forceWebP?: boolean;
  timeoutMs?: number;
  skipWorker?: boolean;
  bypassSizeLimit?: boolean;
  lossless?: boolean;
  minThumbLongEdge?: number;
}

export const UPLOAD_FORMAT_HINT =
  'JPEG, PNG or WebP, maximum 2 MB. Large photos are resized automatically.';

export function formatTooLargeMessage(bytes: number): string {
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `This photo is ${mb} MB. Please choose a photo under 2 MB. Tip: send the photo to yourself on WhatsApp and download it again, or use your phone's resize option.`;
}

function normalizeDeclaredMime(mime: string): AllowedImageMime | null {
  const lower = mime.trim().toLowerCase();
  if (lower === 'image/jpeg' || lower === 'image/jpg') return 'image/jpeg';
  if (lower === 'image/png') return 'image/png';
  if (lower === 'image/webp') return 'image/webp';
  return null;
}

export function detectMimeFromBytes(bytes: Uint8Array): AllowedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

function readUint16(view: DataView, offset: number, littleEndian: boolean): number {
  return offset + 2 <= view.byteLength ? view.getUint16(offset, littleEndian) : 0;
}

function readUint32(view: DataView, offset: number, littleEndian: boolean): number {
  return offset + 4 <= view.byteLength ? view.getUint32(offset, littleEndian) : 0;
}

function parseExifOrientationFromTiff(bytes: Uint8Array, tiffStart: number): number {
  if (tiffStart + 8 > bytes.length) return 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const byteOrder = readUint16(view, tiffStart, false);
  const littleEndian = byteOrder === 0x4949;
  if (!littleEndian && byteOrder !== 0x4d4d) return 1;

  const ifdOffset = readUint32(view, tiffStart + 4, littleEndian);
  const firstIfd = tiffStart + ifdOffset;
  if (firstIfd + 2 > bytes.length) return 1;

  const entryCount = readUint16(view, firstIfd, littleEndian);
  for (let i = 0; i < entryCount; i += 1) {
    const entryOffset = firstIfd + 2 + i * 12;
    if (entryOffset + 12 > bytes.length) break;
    const tag = readUint16(view, entryOffset, littleEndian);
    if (tag === 0x0112) {
      const value = readUint16(view, entryOffset + 8, littleEndian);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}

/**
 * Inspects full file bytes to detect exact image format, hidden metadata chunks (EXIF/GPS/XMP/IPTC/comments),
 * and EXIF orientation tag.
 */
export function inspectImageBytes(bytes: Uint8Array): ImageBinaryInspection {
  const detectedMime = detectMimeFromBytes(bytes);
  if (!detectedMime) {
    return { detectedMime: null, hasMetadata: true, exifOrientation: 1, isRotated: false };
  }

  let hasMetadata = false;
  let exifOrientation = 1;

  if (detectedMime === 'image/jpeg') {
    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1] ?? 0;
      if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
        offset += 2;
        continue;
      }
      const segLen = ((bytes[offset + 2] ?? 0) << 8) | (bytes[offset + 3] ?? 0);
      if (segLen < 2) break;

      // APP1..APP15 or COM (FE): non-essential metadata (EXIF, GPS, XMP, IPTC, ICC, Adobe/Camera comments)
      if ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) {
        // Keep benign JFIF APP0 only; flag APP1 (Exif/XMP), APP13 (IPTC), COM, etc. as metadata.
        if (
          marker === 0xe1 &&
          offset + 10 <= bytes.length &&
          bytes[offset + 4] === 0x45 &&
          bytes[offset + 5] === 0x78 &&
          bytes[offset + 6] === 0x69 &&
          bytes[offset + 7] === 0x66
        ) {
          hasMetadata = true;
          exifOrientation = parseExifOrientationFromTiff(bytes, offset + 10);
        } else if (marker !== 0xe2) {
          // APP2 is commonly color profile ICC_PROFILE; APP1/APP12/APP13/APP14/COM can contain EXIF/XMP/camera info.
          hasMetadata = true;
        }
      }
      offset += 2 + segLen;
    }
  } else if (detectedMime === 'image/png') {
    let offset = 8;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (offset + 12 <= bytes.length) {
      const length = readUint32(view, offset, false);
      const type = String.fromCharCode(
        bytes[offset + 4] ?? 0,
        bytes[offset + 5] ?? 0,
        bytes[offset + 6] ?? 0,
        bytes[offset + 7] ?? 0,
      );
      if (type === 'eXIf') {
        hasMetadata = true;
        exifOrientation = parseExifOrientationFromTiff(bytes, offset + 8);
      } else if (type === 'tEXt' || type === 'iTXt' || type === 'zTXt') {
        hasMetadata = true;
      }
      if (type === 'IEND') break;
      offset += 12 + length;
    }
  } else {
    // WebP RIFF chunks
    let offset = 12;
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    while (offset + 8 <= bytes.length) {
      const fourcc = String.fromCharCode(
        bytes[offset] ?? 0,
        bytes[offset + 1] ?? 0,
        bytes[offset + 2] ?? 0,
        bytes[offset + 3] ?? 0,
      );
      const chunkSize = readUint32(view, offset + 4, true);
      if (fourcc === 'EXIF') {
        hasMetadata = true;
        exifOrientation = parseExifOrientationFromTiff(bytes, offset + 8);
      } else if (fourcc === 'XMP ') {
        hasMetadata = true;
      }
      offset += 8 + chunkSize + (chunkSize % 2);
    }
  }

  return {
    detectedMime,
    hasMetadata,
    exifOrientation,
    isRotated: exifOrientation !== 1,
  };
}

export async function validateAndInspectImage(
  file: File,
  options?: { bypassSizeLimit?: boolean },
): Promise<ImageBinaryInspection & { detectedMime: AllowedImageMime }> {
  if (!options?.bypassSizeLimit && file.size > MAX_UPLOAD_BYTES) {
    throw new ImagePipelineError('too-large', formatTooLargeMessage(file.size));
  }

  if (file.size === 0) {
    throw new ImagePipelineError('invalid-type', 'Please upload a JPEG, PNG or WebP image.');
  }

  const declared = file.type ? normalizeDeclaredMime(file.type) : null;
  if (file.type && !declared) {
    throw new ImagePipelineError('invalid-type', 'Please upload a JPEG, PNG or WebP image.');
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const magicMime = detectMimeFromBytes(bytes);

  if (!magicMime || (declared && declared !== magicMime)) {
    throw new ImagePipelineError('invalid-type', 'Please upload a JPEG, PNG or WebP image.');
  }

  const inspection = inspectImageBytes(bytes);
  return {
    ...inspection,
    detectedMime: magicMime,
  };
}

let cachedWebpSupport: boolean | null = null;

export async function detectWebpSupport(forceWebP?: boolean): Promise<boolean> {
  if (typeof forceWebP === 'boolean') return forceWebP;
  if (cachedWebpSupport !== null) return cachedWebpSupport;

  if (typeof document === 'undefined') {
    cachedWebpSupport = false;
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 2;
    canvas.height = 2;
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', 0.8),
    );
    cachedWebpSupport = Boolean(blob && blob.type === 'image/webp');
  } catch {
    cachedWebpSupport = false;
  }
  return cachedWebpSupport;
}

export function __resetWebpSupportCacheForTest(): void {
  cachedWebpSupport = null;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxLongEdge: number,
): { width: number; height: number } {
  const longEdge = Math.max(width, height);
  if (longEdge <= 0) return { width: 1, height: 1 };
  const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function checkCanvasHasTransparency(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
): boolean {
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) {
    if ((data[i] ?? 255) < 255) {
      return true;
    }
  }
  return false;
}

function drawWithExifOrientation(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  orientation: number,
  targetW: number,
  targetH: number,
): void {
  ctx.save();
  switch (orientation) {
    case 2:
      ctx.transform(-1, 0, 0, 1, targetW, 0);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      break;
    case 3:
      ctx.transform(-1, 0, 0, -1, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      break;
    case 4:
      ctx.transform(1, 0, 0, -1, 0, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);
      break;
    case 5:
      ctx.transform(0, 1, 1, 0, 0, 0);
      ctx.drawImage(img, 0, 0, targetH, targetW);
      break;
    case 6:
      ctx.transform(0, 1, -1, 0, targetW, 0);
      ctx.drawImage(img, 0, 0, targetH, targetW);
      break;
    case 7:
      ctx.transform(0, -1, -1, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetH, targetW);
      break;
    case 8:
      ctx.transform(0, -1, 1, 0, 0, targetH);
      ctx.drawImage(img, 0, 0, targetH, targetW);
      break;
    default:
      ctx.drawImage(img, 0, 0, targetW, targetH);
  }
  ctx.restore();
}

interface DecodedSource {
  width: number;
  height: number;
  drawToCanvas: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}

async function decodeImageOnMainThread(
  file: File,
  exifOrientation: number,
): Promise<DecodedSource> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bitmap.width,
        height: bitmap.height,
        drawToCanvas: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fall back to standard createImageBitmap or <img> below.
    }
  }

  const objectUrl = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image file.'));
    el.src = objectUrl;
  });

  const browserAutoOrients =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('image-orientation', 'from-image');

  const swapped = !browserAutoOrients && exifOrientation >= 5 && exifOrientation <= 8;
  const width = swapped ? img.naturalHeight : img.naturalWidth;
  const height = swapped ? img.naturalWidth : img.naturalHeight;

  return {
    width,
    height,
    drawToCanvas: (ctx, w, h) => {
      if (browserAutoOrients || exifOrientation <= 1) {
        ctx.drawImage(img, 0, 0, w, h);
      } else {
        drawWithExifOrientation(ctx, img, exifOrientation, w, h);
      }
    },
    cleanup: () => URL.revokeObjectURL(objectUrl),
  };
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function readActualBlobDimensions(blob: Blob, fallbackW: number, fallbackH: number) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(blob);
      const res = { width: bmp.width, height: bmp.height };
      bmp.close();
      return res;
    } catch {
      // Fallback below
    }
  }
  if (typeof Image !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Failed to measure output dimensions.'));
        el.src = url;
      });
      return { width: img.naturalWidth || fallbackW, height: img.naturalHeight || fallbackH };
    } catch {
      return { width: fallbackW, height: fallbackH };
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  return { width: fallbackW, height: fallbackH };
}

/**
 * Evaluates Section 5: keeps original only when within dimension limits,
 * strictly/cleanly smaller than newBlob, not rotated by EXIF, and free of hidden metadata.
 */
export function shouldKeepOriginalVariant(params: {
  originalFile: File;
  encodedBlob: Blob;
  decodedWidth: number;
  decodedHeight: number;
  maxLongEdge: number;
  isRotated: boolean;
  hasMetadata: boolean;
}): boolean {
  const {
    originalFile,
    encodedBlob,
    decodedWidth,
    decodedHeight,
    maxLongEdge,
    isRotated,
    hasMetadata,
  } = params;
  const withinBounds = Math.max(decodedWidth, decodedHeight) <= maxLongEdge;
  return withinBounds && originalFile.size <= encodedBlob.size && !isRotated && !hasMetadata;
}

async function encodeCanvasOnMainThread(
  decoded: DecodedSource,
  maxLongEdge: number,
  isThumb: boolean,
  supportsWebp: boolean,
  lossless = false,
): Promise<{ blob: Blob; mimeType: string; width: number; height: number }> {
  const { width, height } = computeScaledDimensions(decoded.width, decoded.height, maxLongEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new ImagePipelineError(
      'processing-failed',
      'We could not process this image. Please try a different photo.',
    );
  }

  if (lossless) {
    ctx.imageSmoothingEnabled = false;
  }

  decoded.drawToCanvas(ctx, width, height);

  if (lossless) {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob) {
      return { blob: pngBlob, mimeType: pngBlob.type || 'image/png', width, height };
    }
    throw new ImagePipelineError(
      'processing-failed',
      'We could not process this image. Please try a different photo.',
    );
  }

  const hasAlpha = checkCanvasHasTransparency(ctx, width, height);

  if (supportsWebp) {
    const qualities = isThumb ? [IMAGE_THUMB_WEBP_QUALITY, 0.68, 0.58] : [IMAGE_WEBP_QUALITY];
    let bestBlob: Blob | null = null;
    for (const q of qualities) {
      const candidate = await canvasToBlob(canvas, 'image/webp', q);
      if (candidate && candidate.type === 'image/webp') {
        bestBlob = candidate;
        if (!isThumb || candidate.size <= IMAGE_THUMB_TARGET_BYTES) {
          break;
        }
      }
    }
    if (bestBlob) {
      return { blob: bestBlob, mimeType: bestBlob.type, width, height };
    }
  }

  if (hasAlpha) {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob) {
      return { blob: pngBlob, mimeType: pngBlob.type || 'image/png', width, height };
    }
  } else {
    const targetBytes = isThumb ? IMAGE_THUMB_TARGET_BYTES : IMAGE_JPEG_TARGET_BYTES;
    const qualities = isThumb ? IMAGE_THUMB_JPEG_QUALITIES : IMAGE_JPEG_QUALITIES;
    let bestJpeg: Blob | null = null;
    for (const q of qualities) {
      const candidate = await canvasToBlob(canvas, 'image/jpeg', q);
      if (candidate) {
        bestJpeg = candidate;
        if (candidate.size <= targetBytes) {
          break;
        }
      }
    }
    if (bestJpeg) {
      return { blob: bestJpeg, mimeType: bestJpeg.type || 'image/jpeg', width, height };
    }
  }

  throw new ImagePipelineError(
    'processing-failed',
    'We could not process this image. Please try a different photo.',
  );
}

interface WorkerEncodedResponse {
  ok: true;
  full: { blob: Blob; mimeType: string; width: number; height: number };
  thumb: { blob: Blob; mimeType: string; width: number; height: number };
  decodedWidth: number;
  decodedHeight: number;
}

interface WorkerErrorResponse {
  ok: false;
  error: string;
}

function canUseWorkerPipeline(): boolean {
  return (
    typeof Worker !== 'undefined' &&
    typeof OffscreenCanvas !== 'undefined' &&
    typeof createImageBitmap === 'function'
  );
}

async function runWorkerPipeline(
  file: File,
  supportsWebp: boolean,
  timeoutMs: number,
  thumbMaxLongEdge: number,
  lossless: boolean,
): Promise<WorkerEncodedResponse> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(new URL('./imageWorker.ts', import.meta.url), { type: 'module' });
    } catch (err) {
      reject(err instanceof Error ? err : new Error('Worker unavailable'));
      return;
    }

    const timer = window.setTimeout(() => {
      worker.terminate();
      reject(
        new ImagePipelineError(
          'timeout',
          'Image processing timed out after 20 seconds. Please try again.',
        ),
      );
    }, timeoutMs);

    worker.onmessage = (event: MessageEvent<WorkerEncodedResponse | WorkerErrorResponse>) => {
      window.clearTimeout(timer);
      worker.terminate();
      if (event.data.ok) {
        resolve(event.data);
      } else {
        reject(new ImagePipelineError('processing-failed', event.data.error));
      }
    };

    worker.onerror = () => {
      window.clearTimeout(timer);
      worker.terminate();
      reject(new Error('Image worker failed'));
    };

    worker.postMessage({
      file,
      supportsWebp,
      lossless,
      constants: {
        IMAGE_MAX_LONG_EDGE,
        IMAGE_THUMB_MAX_LONG_EDGE: thumbMaxLongEdge,
        IMAGE_WEBP_QUALITY,
        IMAGE_THUMB_WEBP_QUALITY,
        IMAGE_JPEG_QUALITIES,
        IMAGE_THUMB_JPEG_QUALITIES,
        IMAGE_JPEG_TARGET_BYTES,
        IMAGE_THUMB_TARGET_BYTES,
      },
    });
  });
}

async function runWithTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new ImagePipelineError(
          'timeout',
          'Image processing timed out after 20 seconds. Please try again.',
        ),
      );
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      },
    );
  });
}

async function finalizeVariant(
  originalFile: File,
  encoded: { blob: Blob; mimeType: string; width: number; height: number },
  decodedWidth: number,
  decodedHeight: number,
  maxLongEdge: number,
  inspection: ImageBinaryInspection & { detectedMime: AllowedImageMime },
): Promise<ProcessedVariant> {
  const keepOriginal = shouldKeepOriginalVariant({
    originalFile,
    encodedBlob: encoded.blob,
    decodedWidth,
    decodedHeight,
    maxLongEdge,
    isRotated: inspection.isRotated,
    hasMetadata: inspection.hasMetadata,
  });

  if (keepOriginal) {
    const measured = await readActualBlobDimensions(originalFile, decodedWidth, decodedHeight);
    return {
      blob: originalFile,
      mimeType: inspection.detectedMime,
      width: measured.width,
      height: measured.height,
      bytes: originalFile.size,
      keptOriginal: true,
    };
  }

  const measured = await readActualBlobDimensions(encoded.blob, encoded.width, encoded.height);
  return {
    blob: encoded.blob,
    mimeType: encoded.blob.type || encoded.mimeType,
    width: measured.width,
    height: measured.height,
    bytes: encoded.blob.size,
    keptOriginal: false,
  };
}

/**
 * Single shared image processing pipeline used by every upload and backup-import entry point.
 * Steps: (a) validate bytes/size, (b) decode upright, (c) full + thumb, (d) WebP or alpha PNG/JPEG,
 * (e) keep smaller clean original if metadata-free & unrotated, (f) verify real output dimensions/size.
 */
export async function processImage(
  file: File,
  options: ProcessImageOptions = {},
): Promise<ProcessedImageResult> {
  const inspection = await validateAndInspectImage(file, {
    bypassSizeLimit: options.bypassSizeLimit,
  });
  const supportsWebp = await detectWebpSupport(options.forceWebP);
  const timeoutMs = options.timeoutMs ?? IMAGE_PROCESSING_TIMEOUT_MS;
  const lossless = options.lossless === true;
  const thumbMaxLongEdge = Math.max(
    IMAGE_THUMB_MAX_LONG_EDGE,
    options.minThumbLongEdge ?? (lossless ? 600 : IMAGE_THUMB_MAX_LONG_EDGE),
  );

  let encodedFull: { blob: Blob; mimeType: string; width: number; height: number };
  let encodedThumb: { blob: Blob; mimeType: string; width: number; height: number };
  let decodedWidth: number;
  let decodedHeight: number;

  if (!options.skipWorker && canUseWorkerPipeline()) {
    try {
      const workerResult = await runWorkerPipeline(
        file,
        supportsWebp,
        timeoutMs,
        thumbMaxLongEdge,
        lossless,
      );
      encodedFull = workerResult.full;
      encodedThumb = workerResult.thumb;
      decodedWidth = workerResult.decodedWidth;
      decodedHeight = workerResult.decodedHeight;
    } catch (workerErr) {
      if (workerErr instanceof ImagePipelineError && workerErr.code === 'timeout') {
        throw workerErr;
      }
      const decoded = await runWithTimeout(
        decodeImageOnMainThread(file, inspection.exifOrientation),
        timeoutMs,
      );
      try {
        decodedWidth = decoded.width;
        decodedHeight = decoded.height;
        encodedFull = await runWithTimeout(
          encodeCanvasOnMainThread(decoded, IMAGE_MAX_LONG_EDGE, false, supportsWebp, lossless),
          timeoutMs,
        );
        encodedThumb = await runWithTimeout(
          encodeCanvasOnMainThread(decoded, thumbMaxLongEdge, true, supportsWebp, lossless),
          timeoutMs,
        );
      } finally {
        decoded.cleanup();
      }
    }
  } else {
    const decoded = await runWithTimeout(
      decodeImageOnMainThread(file, inspection.exifOrientation),
      timeoutMs,
    );
    try {
      decodedWidth = decoded.width;
      decodedHeight = decoded.height;
      encodedFull = await runWithTimeout(
        encodeCanvasOnMainThread(decoded, IMAGE_MAX_LONG_EDGE, false, supportsWebp, lossless),
        timeoutMs,
      );
      encodedThumb = await runWithTimeout(
        encodeCanvasOnMainThread(decoded, thumbMaxLongEdge, true, supportsWebp, lossless),
        timeoutMs,
      );
    } finally {
      decoded.cleanup();
    }
  }

  const [full, thumb] = await Promise.all([
    finalizeVariant(
      file,
      encodedFull,
      decodedWidth,
      decodedHeight,
      IMAGE_MAX_LONG_EDGE,
      inspection,
    ),
    finalizeVariant(
      file,
      encodedThumb,
      decodedWidth,
      decodedHeight,
      thumbMaxLongEdge,
      inspection,
    ),
  ]);

  return { full, thumb };
}
