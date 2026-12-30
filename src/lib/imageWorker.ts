interface WorkerRequest {
  file: File;
  supportsWebp: boolean;
  lossless?: boolean;
  constants: {
    IMAGE_MAX_LONG_EDGE: number;
    IMAGE_THUMB_MAX_LONG_EDGE: number;
    IMAGE_WEBP_QUALITY: number;
    IMAGE_THUMB_WEBP_QUALITY: number;
    IMAGE_JPEG_QUALITIES: readonly number[];
    IMAGE_THUMB_JPEG_QUALITIES: readonly number[];
    IMAGE_JPEG_TARGET_BYTES: number;
    IMAGE_THUMB_TARGET_BYTES: number;
  };
}

function computeSize(width: number, height: number, maxLongEdge: number) {
  const longEdge = Math.max(width, height);
  const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

function hasTransparency(
  ctx: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
): boolean {
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 4) {
    if ((data[i] ?? 255) < 255) return true;
  }
  return false;
}

async function encodeVariant(
  bitmap: ImageBitmap,
  maxLongEdge: number,
  isThumb: boolean,
  supportsWebp: boolean,
  lossless: boolean,
  constants: WorkerRequest['constants'],
) {
  const { width, height } = computeSize(bitmap.width, bitmap.height, maxLongEdge);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('We could not process this image. Please try a different photo.');
  }
  if (lossless) {
    ctx.imageSmoothingEnabled = false;
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  if (lossless) {
    const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
    return { blob: pngBlob, mimeType: pngBlob.type || 'image/png', width, height };
  }

  const alpha = hasTransparency(ctx, width, height);

  if (supportsWebp) {
    const qualities = isThumb
      ? [constants.IMAGE_THUMB_WEBP_QUALITY, 0.68, 0.58]
      : [constants.IMAGE_WEBP_QUALITY];
    let best: Blob | null = null;
    for (const quality of qualities) {
      try {
        const candidate = await canvas.convertToBlob({ type: 'image/webp', quality });
        if (candidate.type === 'image/webp') {
          best = candidate;
          if (!isThumb || candidate.size <= constants.IMAGE_THUMB_TARGET_BYTES) break;
        }
      } catch {
        // Fallback below
      }
    }
    if (best) return { blob: best, mimeType: best.type, width, height };
  }

  if (alpha) {
    const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
    return { blob: pngBlob, mimeType: pngBlob.type || 'image/png', width, height };
  }

  const targetBytes = isThumb
    ? constants.IMAGE_THUMB_TARGET_BYTES
    : constants.IMAGE_JPEG_TARGET_BYTES;
  const qualities = isThumb ? constants.IMAGE_THUMB_JPEG_QUALITIES : constants.IMAGE_JPEG_QUALITIES;
  let bestJpeg: Blob | null = null;
  for (const quality of qualities) {
    const candidate = await canvas.convertToBlob({ type: 'image/jpeg', quality });
    bestJpeg = candidate;
    if (candidate.size <= targetBytes) break;
  }
  if (!bestJpeg) {
    throw new Error('We could not process this image. Please try a different photo.');
  }
  return { blob: bestJpeg, mimeType: bestJpeg.type || 'image/jpeg', width, height };
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  let bitmap: ImageBitmap | null = null;
  try {
    const { file, supportsWebp, lossless = false, constants } = event.data;
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const full = await encodeVariant(
      bitmap,
      constants.IMAGE_MAX_LONG_EDGE,
      false,
      supportsWebp,
      lossless,
      constants,
    );
    const thumb = await encodeVariant(
      bitmap,
      constants.IMAGE_THUMB_MAX_LONG_EDGE,
      true,
      supportsWebp,
      lossless,
      constants,
    );
    self.postMessage({
      ok: true,
      full,
      thumb,
      decodedWidth: bitmap.width,
      decodedHeight: bitmap.height,
    });
  } catch (err) {
    const msg =
      err instanceof Error
        ? err.message
        : 'We could not process this image. Please try a different photo.';
    self.postMessage({ ok: false, error: msg });
  } finally {
    bitmap?.close();
  }
};
