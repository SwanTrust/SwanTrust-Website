// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import {
  IMAGE_JPEG_TARGET_BYTES,
  IMAGE_MAX_LONG_EDGE,
  IMAGE_THUMB_MAX_LONG_EDGE,
  ImagePipelineError,
  MAX_UPLOAD_BYTES,
  __resetWebpSupportCacheForTest,
  computeScaledDimensions,
  detectMimeFromBytes,
  formatTooLargeMessage,
  inspectImageBytes,
  processImage,
  shouldKeepOriginalVariant,
  validateAndInspectImage,
} from './imagePipeline';

function makeJpegBytes(options?: {
  withExif?: boolean;
  orientation?: number;
  withGps?: boolean;
  totalSize?: number;
}): Uint8Array<ArrayBuffer> {
  const header: number[] = [0xff, 0xd8];
  if (options?.withExif) {
    // Minimal TIFF inside APP1 Exif segment
    const orientation = options.orientation ?? 1;
    const entries: number[] = [
      // Tag 0x0112 (Orientation), type SHORT (3), count 1, value
      0x01,
      0x12,
      0x00,
      0x03,
      0x00,
      0x00,
      0x00,
      0x01,
      (orientation >> 8) & 0xff,
      orientation & 0xff,
      0x00,
      0x00,
    ];
    if (options.withGps) {
      // Tag 0x8825 (GPSInfo IFD Pointer)
      entries.push(0x88, 0x25, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x20);
    }
    const ifdCount = options.withGps ? 2 : 1;
    const tiff = [
      0x4d,
      0x4d,
      0x00,
      0x2a,
      0x00,
      0x00,
      0x00,
      0x08, // MM, 42, IFD offset 8
      (ifdCount >> 8) & 0xff,
      ifdCount & 0xff,
      ...entries,
      0x00,
      0x00,
      0x00,
      0x00,
    ];
    const app1Payload = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff];
    const segLen = app1Payload.length + 2;
    header.push(0xff, 0xe1, (segLen >> 8) & 0xff, segLen & 0xff, ...app1Payload);
  } else {
    // Clean APP0 JFIF segment
    header.push(0xff, 0xe0, 0x00, 0x06, 0x4a, 0x46, 0x49, 0x46, 0x00);
  }
  header.push(0xff, 0xda, 0x00, 0x02, 0xff, 0xd9);

  const targetLen = Math.max(header.length, options?.totalSize ?? 32);
  const out = new Uint8Array(targetLen);
  out.set(header, 0);
  if (targetLen > header.length) {
    // Keep EOI at end
    out.set([0xff, 0xd9], targetLen - 2);
  }
  return out;
}

function makePngBytes(withMetadataChunk = false, size = 32): Uint8Array<ArrayBuffer> {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const chunk = withMetadataChunk
    ? [0x00, 0x00, 0x00, 0x04, 0x74, 0x45, 0x58, 0x74, 0x61, 0x62, 0x63, 0x64, 0, 0, 0, 0] // tEXt
    : [0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]; // IEND
  const out = new Uint8Array(Math.max(size, sig.length + chunk.length));
  out.set(sig, 0);
  out.set(chunk, sig.length);
  return out;
}

function makeWebpBytes(): Uint8Array<ArrayBuffer> {
  const arr = new Uint8Array(24);
  arr.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  arr.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  arr.set([0x56, 0x50, 0x38, 0x20], 12); // VP8
  return arr;
}

describe('imagePipeline validation, magic bytes, EXIF inspection, and sizing', () => {
  it('accepts JPEG, PNG, and WebP and rejects GIF, PDF, HEIC, and renamed fake files', async () => {
    const jpg = new File([makeJpegBytes()], 'photo.jpg', { type: 'image/jpeg' });
    const png = new File([makePngBytes()], 'logo.png', { type: 'image/png' });
    const webp = new File([makeWebpBytes()], 'pic.webp', { type: 'image/webp' });

    expect((await validateAndInspectImage(jpg)).detectedMime).toBe('image/jpeg');
    expect((await validateAndInspectImage(png)).detectedMime).toBe('image/png');
    expect((await validateAndInspectImage(webp)).detectedMime).toBe('image/webp');

    // GIF header renamed to .jpg
    const gifHeader = new TextEncoder().encode('GIF89a......');
    const renamedGif = new File([gifHeader], 'fake.jpg', { type: 'image/jpeg' });
    await expect(validateAndInspectImage(renamedGif)).rejects.toMatchObject({
      code: 'invalid-type',
      message: 'Please upload a JPEG, PNG or WebP image.',
    });

    // PDF file
    const pdf = new File([new TextEncoder().encode('%PDF-1.7....')], 'doc.pdf', {
      type: 'application/pdf',
    });
    await expect(validateAndInspectImage(pdf)).rejects.toMatchObject({
      code: 'invalid-type',
      message: 'Please upload a JPEG, PNG or WebP image.',
    });

    // HEIC file
    const heic = new File([new Uint8Array(24)], 'iphone.heic', { type: 'image/heic' });
    await expect(validateAndInspectImage(heic)).rejects.toMatchObject({
      code: 'invalid-type',
      message: 'Please upload a JPEG, PNG or WebP image.',
    });

    // PNG renamed with image/jpeg declared MIME
    const mismatch = new File([makePngBytes()], 'spoof.jpg', { type: 'image/jpeg' });
    await expect(validateAndInspectImage(mismatch)).rejects.toMatchObject({
      code: 'invalid-type',
    });
  });

  it('accepts exact 2 MB files and rejects files just over 2 MB with the required tip message', async () => {
    const exactTwoMb = new File([makeJpegBytes({ totalSize: MAX_UPLOAD_BYTES })], 'exact.jpg', {
      type: 'image/jpeg',
    });
    const inspected = await validateAndInspectImage(exactTwoMb);
    expect(inspected.detectedMime).toBe('image/jpeg');

    const overTwoMb = new File([makeJpegBytes({ totalSize: MAX_UPLOAD_BYTES + 1 })], 'over.jpg', {
      type: 'image/jpeg',
    });
    await expect(validateAndInspectImage(overTwoMb)).rejects.toMatchObject({
      code: 'too-large',
      message: formatTooLargeMessage(MAX_UPLOAD_BYTES + 1),
    });
    expect(formatTooLargeMessage(Math.round(4.8 * 1024 * 1024))).toBe(
      "This photo is 4.8 MB. Please choose a photo under 2 MB. Tip: send the photo to yourself on WhatsApp and download it again, or use your phone's resize option.",
    );
  });

  it('detects EXIF orientation, GPS metadata, and PNG metadata chunks accurately', () => {
    const cleanJpg = inspectImageBytes(makeJpegBytes({ withExif: false }));
    expect(cleanJpg.hasMetadata).toBe(false);
    expect(cleanJpg.isRotated).toBe(false);

    const rotatedGpsJpg = inspectImageBytes(
      makeJpegBytes({ withExif: true, orientation: 6, withGps: true }),
    );
    expect(rotatedGpsJpg.hasMetadata).toBe(true);
    expect(rotatedGpsJpg.exifOrientation).toBe(6);
    expect(rotatedGpsJpg.isRotated).toBe(true);

    const cleanPng = inspectImageBytes(makePngBytes(false));
    expect(cleanPng.hasMetadata).toBe(false);
    const metaPng = inspectImageBytes(makePngBytes(true));
    expect(metaPng.hasMetadata).toBe(true);
  });

  it('applies the smaller-version safety rule strictly', () => {
    const cleanTinyPng = new File([makePngBytes(false, 1913)], 'tiny.png', { type: 'image/png' });
    const largerEncoded = new Blob([new Uint8Array(1996)], { type: 'image/webp' });

    expect(
      shouldKeepOriginalVariant({
        originalFile: cleanTinyPng,
        encodedBlob: largerEncoded,
        decodedWidth: 400,
        decodedHeight: 300,
        maxLongEdge: IMAGE_MAX_LONG_EDGE,
        isRotated: false,
        hasMetadata: false,
      }),
    ).toBe(true);

    // Must NOT keep original if EXIF/GPS metadata is present
    expect(
      shouldKeepOriginalVariant({
        originalFile: cleanTinyPng,
        encodedBlob: largerEncoded,
        decodedWidth: 400,
        decodedHeight: 300,
        maxLongEdge: IMAGE_MAX_LONG_EDGE,
        isRotated: false,
        hasMetadata: true,
      }),
    ).toBe(false);

    // Must NOT keep original if rotated by EXIF
    expect(
      shouldKeepOriginalVariant({
        originalFile: cleanTinyPng,
        encodedBlob: largerEncoded,
        decodedWidth: 400,
        decodedHeight: 300,
        maxLongEdge: IMAGE_MAX_LONG_EDGE,
        isRotated: true,
        hasMetadata: false,
      }),
    ).toBe(false);

    // Must NOT keep original for thumbnail if width > 600px even if clean
    expect(
      shouldKeepOriginalVariant({
        originalFile: new File([new Uint8Array(50_000)], '800.jpg', { type: 'image/jpeg' }),
        encodedBlob: new Blob([new Uint8Array(60_000)], { type: 'image/webp' }),
        decodedWidth: 800,
        decodedHeight: 600,
        maxLongEdge: IMAGE_THUMB_MAX_LONG_EDGE,
        isRotated: false,
        hasMetadata: false,
      }),
    ).toBe(false);
  });

  it('scales dimensions safely without upscaling', () => {
    expect(computeScaledDimensions(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(computeScaledDimensions(3000, 4000, 600)).toEqual({ width: 450, height: 600 });
    expect(computeScaledDimensions(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});

describe('processImage WebP, non-WebP fallback, transparency, and real output measurement', () => {
  function setupCanvasMock(options: {
    sourceWidth: number;
    sourceHeight: number;
    hasAlpha: boolean;
    encodeSizes: Record<string, number>;
    failEncoding?: boolean;
  }) {
    let bitmapCalls = 0;
    const origCreateImageBitmap = globalThis.createImageBitmap;
    const blobDimensions = new WeakMap<Blob, { w: number; h: number }>();

    vi.stubGlobal('createImageBitmap', (input: Blob) => {
      bitmapCalls += 1;
      if (bitmapCalls === 1) {
        return Promise.resolve({
          width: options.sourceWidth,
          height: options.sourceHeight,
          close: () => undefined,
        } as ImageBitmap);
      }
      const dims = blobDimensions.get(input);
      return Promise.resolve({
        width: dims?.w ?? options.sourceWidth,
        height: dims?.h ?? options.sourceHeight,
        close: () => undefined,
      } as ImageBitmap);
    });

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      return {
        drawImage: () => undefined,
        getImageData: () => ({
          data: new Uint8ClampedArray([10, 20, 30, options.hasAlpha ? 0 : 255, 40, 50, 60, 255]),
        }),
      } as unknown as CanvasRenderingContext2D;
    });

    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback: BlobCallback,
      mime = 'image/png',
      quality = 0.92,
    ) {
      if (options.failEncoding) {
        callback(null);
        return;
      }
      const key = `${mime}@${String(quality)}`;
      const fallbackSize = mime === 'image/webp' ? 120_000 : mime === 'image/png' ? 2_200 : 350_000;
      const size = options.encodeSizes[key] ?? options.encodeSizes[mime] ?? fallbackSize;
      const blob = new Blob([new Uint8Array(size)], { type: mime });
      blobDimensions.set(blob, { w: this.width, h: this.height });
      callback(blob);
    });

    return () => {
      vi.restoreAllMocks();
      globalThis.createImageBitmap = origCreateImageBitmap;
      __resetWebpSupportCacheForTest();
    };
  }

  it('produces WebP full (1600px) and thumbnail (600px) reading real output metadata when WebP is enabled', async () => {
    const cleanup = setupCanvasMock({
      sourceWidth: 4000,
      sourceHeight: 3000,
      hasAlpha: false,
      encodeSizes: { 'image/webp': 180_000 },
    });

    try {
      const file = new File(
        [makeJpegBytes({ withExif: true, withGps: true, totalSize: 900_000 })],
        'camp.jpg',
        {
          type: 'image/jpeg',
        },
      );
      const res = await processImage(file, { forceWebP: true, skipWorker: true });

      expect(res.full.mimeType).toBe('image/webp');
      expect(res.full.width).toBe(1600);
      expect(res.full.height).toBe(1200);
      expect(res.full.bytes).toBe(180_000);
      expect(res.full.keptOriginal).toBe(false);

      expect(res.thumb.mimeType).toBe('image/webp');
      expect(res.thumb.width).toBe(600);
      expect(res.thumb.height).toBe(450);
      expect(res.thumb.bytes).toBe(180_000);
      expect(res.thumb.keptOriginal).toBe(false);
    } finally {
      cleanup();
    }
  });

  it('uses JPEG quality fallback ladder under 400 KB and PNG for transparent images when WebP is off', async () => {
    const cleanupOpaque = setupCanvasMock({
      sourceWidth: 3200,
      sourceHeight: 2400,
      hasAlpha: false,
      encodeSizes: {
        'image/jpeg@0.82': 520_000,
        'image/jpeg@0.75': 360_000,
        'image/jpeg@0.68': 240_000,
        'image/jpeg@0.78': 75_000,
      },
    });

    try {
      const file = new File([makeJpegBytes({ totalSize: 1_200_000 })], 'safari.jpg', {
        type: 'image/jpeg',
      });
      const res = await processImage(file, { forceWebP: false, skipWorker: true });
      expect(res.full.mimeType).toBe('image/jpeg');
      expect(res.full.bytes).toBeLessThanOrEqual(IMAGE_JPEG_TARGET_BYTES);
      expect(res.full.bytes).toBe(360_000);
      expect(res.thumb.mimeType).toBe('image/jpeg');
      expect(res.thumb.bytes).toBe(75_000);
    } finally {
      cleanupOpaque();
    }

    const cleanupAlpha = setupCanvasMock({
      sourceWidth: 1000,
      sourceHeight: 800,
      hasAlpha: true,
      encodeSizes: { 'image/png': 140_000 },
    });

    try {
      const png = new File([makePngBytes(false, 400_000)], 'badge.png', { type: 'image/png' });
      const res = await processImage(png, { forceWebP: false, skipWorker: true });
      expect(res.full.mimeType).toBe('image/png');
      expect(res.thumb.mimeType).toBe('image/png');
      expect(res.full.width).toBe(1000);
      expect(res.thumb.width).toBe(600);
    } finally {
      cleanupAlpha();
    }
  });

  it('keeps clean tiny transparent PNG without inflating size and never saves unprocessed raw fallback when encoding fails', async () => {
    const cleanupSmallPng = setupCanvasMock({
      sourceWidth: 400,
      sourceHeight: 300,
      hasAlpha: true,
      encodeSizes: { 'image/webp': 1996 },
    });

    try {
      const tinyPng = new File([makePngBytes(false, 1913)], 'tiny.png', { type: 'image/png' });
      const res = await processImage(tinyPng, { forceWebP: true, skipWorker: true });
      expect(res.full.keptOriginal).toBe(true);
      expect(res.full.bytes).toBe(1913);
      expect(res.thumb.keptOriginal).toBe(true);
      expect(res.thumb.bytes).toBe(1913);
    } finally {
      cleanupSmallPng();
    }

    const cleanupFail = setupCanvasMock({
      sourceWidth: 1600,
      sourceHeight: 1200,
      hasAlpha: false,
      encodeSizes: {},
      failEncoding: true,
    });

    try {
      const file = new File([makeJpegBytes({ totalSize: 20_000 })], 'broken.jpg', {
        type: 'image/jpeg',
      });
      await expect(processImage(file, { forceWebP: true, skipWorker: true })).rejects.toThrow(
        ImagePipelineError,
      );
    } finally {
      cleanupFail();
    }
  });

  it('detects magic bytes only for JPEG, PNG, and WebP', () => {
    expect(detectMimeFromBytes(new Uint8Array([0, 1, 2]))).toBeNull();
    expect(detectMimeFromBytes(makeJpegBytes())).toBe('image/jpeg');
    expect(detectMimeFromBytes(makePngBytes())).toBe('image/png');
    expect(detectMimeFromBytes(makeWebpBytes())).toBe('image/webp');
  });

  it('encodes QR images losslessly as PNG and never shrinks below 600px when lossless is enabled', async () => {
    const cleanup = setupCanvasMock({
      sourceWidth: 1024,
      sourceHeight: 1024,
      hasAlpha: false,
      encodeSizes: {
        'image/png': 24_000,
        'image/webp': 9_000,
      },
    });

    try {
      const qrFile = new File([makePngBytes(false, 40_000)], 'qr.png', { type: 'image/png' });
      const res = await processImage(qrFile, {
        forceWebP: true,
        skipWorker: true,
        lossless: true,
        minThumbLongEdge: 600,
      });
      expect(res.full.mimeType).toBe('image/png');
      expect(res.full.width).toBe(1024);
      expect(res.thumb.mimeType).toBe('image/png');
      expect(res.thumb.width).toBe(600);
    } finally {
      cleanup();
    }
  });
});
