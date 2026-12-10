import { useEffect, useState } from 'react';
import { getStoredImage, type ImageVariantSize } from './imageDb';

export const IDB_IMAGE_PREFIX = 'idb:';
export const UPL_IMAGE_PREFIX = 'upl:';

export function isIdbImageKey(src: string): boolean {
  return src.trim().startsWith(IDB_IMAGE_PREFIX);
}

export function extractIdbImageId(src: string): string {
  return src.trim().slice(IDB_IMAGE_PREFIX.length);
}

export function isUplImageKey(src: string): boolean {
  return src.trim().startsWith(UPL_IMAGE_PREFIX);
}

export function extractUplImageFilename(src: string): string {
  return src.trim().slice(UPL_IMAGE_PREFIX.length).replace(/^\/+/, '');
}

export function resolveImageSrc(src: string, size: ImageVariantSize = 'full'): string {
  const trimmed = src.trim();
  if (trimmed.length === 0 || isIdbImageKey(trimmed)) {
    return '';
  }
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  if (isUplImageKey(trimmed)) {
    const filename = extractUplImageFilename(trimmed);
    if (!filename) return '';
    const folder = size === 'thumb' ? 'thumb' : 'full';
    return `${normalizedBase}uploads/${folder}/${filename}`;
  }
  const cleanPath = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
  return `${normalizedBase}${cleanPath}`;
}

export interface ResolvedImageState {
  resolvedSrc: string;
  isResolving: boolean;
}

/**
 * Resolves static /images and upl: paths immediately and loads "idb:" keys from IndexedDB
 * into object URLs, selecting thumbnail (falling back to full for legacy assets) or full blobs,
 * and revoking object URLs cleanly on unmount or key change.
 */
export function useImageSrc(src: string, size: ImageVariantSize = 'full'): ResolvedImageState {
  const trimmed = src.trim();
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => resolveImageSrc(trimmed, size));
  const [isResolving, setIsResolving] = useState<boolean>(() => isIdbImageKey(trimmed));

  useEffect(() => {
    if (!isIdbImageKey(trimmed)) {
      setIsResolving(false);
      setResolvedSrc(resolveImageSrc(trimmed, size));
      return undefined;
    }

    let cancelled = false;
    let objectUrl: string | null = null;
    setIsResolving(true);

    const id = extractIdbImageId(trimmed);
    void getStoredImage(id)
      .then((record) => {
        if (cancelled) return;
        if (record) {
          const chosenBlob = size === 'thumb' ? (record.thumbBlob ?? record.blob) : record.blob;
          objectUrl = URL.createObjectURL(chosenBlob);
          setResolvedSrc(objectUrl);
        } else {
          setResolvedSrc('');
        }
        setIsResolving(false);
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedSrc('');
          setIsResolving(false);
        }
      });

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [size, trimmed]);

  return { resolvedSrc, isResolving };
}

export function getPlaceholderLabel(alt: string, fallback = 'Photograph pending'): string {
  const trimmed = alt.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}
