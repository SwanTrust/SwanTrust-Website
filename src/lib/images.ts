import { useEffect, useState } from 'react';
import { getStoredImage } from './imageDb';

export const IDB_IMAGE_PREFIX = 'idb:';

export function isIdbImageKey(src: string): boolean {
  return src.trim().startsWith(IDB_IMAGE_PREFIX);
}

export function extractIdbImageId(src: string): string {
  return src.trim().slice(IDB_IMAGE_PREFIX.length);
}

export function resolveImageSrc(src: string): string {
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
  const cleanPath = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
  return `${normalizedBase}${cleanPath}`;
}

export interface ResolvedImageState {
  resolvedSrc: string;
  isResolving: boolean;
}

/**
 * Resolves static /images paths immediately and loads "idb:" keys from IndexedDB
 * into object URLs, revoking object URLs cleanly on unmount or key change.
 */
export function useImageSrc(src: string): ResolvedImageState {
  const trimmed = src.trim();
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => resolveImageSrc(trimmed));
  const [isResolving, setIsResolving] = useState<boolean>(() => isIdbImageKey(trimmed));

  useEffect(() => {
    if (!isIdbImageKey(trimmed)) {
      setIsResolving(false);
      setResolvedSrc(resolveImageSrc(trimmed));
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
          objectUrl = URL.createObjectURL(record.blob);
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
  }, [trimmed]);

  return { resolvedSrc, isResolving };
}

export function getPlaceholderLabel(alt: string, fallback = 'Photograph pending'): string {
  const trimmed = alt.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}
