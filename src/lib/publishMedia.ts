import type { SiteContent } from '@/content/schema';
import { getStoredImage, type StoredImageRecord } from './imageDb';
import { extractIdbImageId, isIdbImageKey } from './images';

export interface PendingUploadFile {
  idbKey: string;
  uplKey: string;
  fullRepoPath: string;
  thumbRepoPath: string;
  fullBlob: Blob;
  thumbBlob: Blob;
}

export function mimeTypeToExtension(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('webp')) return 'webp';
  if (lower.includes('png')) return 'png';
  if (lower.includes('jpeg') || lower.includes('jpg')) return 'jpg';
  return 'webp';
}

export function collectIdbKeysFromContent(content: SiteContent): string[] {
  const found = new Set<string>();

  const visit = (value: unknown): void => {
    if (typeof value === 'string') {
      if (isIdbImageKey(value)) {
        found.add(value.trim());
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (value && typeof value === 'object') {
      for (const entry of Object.values(value)) visit(entry);
    }
  };

  visit(content);
  return Array.from(found);
}

export function rewriteContentImageKeys(
  content: SiteContent,
  keyMap: ReadonlyMap<string, string>,
): SiteContent {
  if (keyMap.size === 0) return content;

  const transform = (value: unknown): unknown => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return keyMap.get(trimmed) ?? value;
    }
    if (Array.isArray(value)) {
      return value.map((item) => transform(item));
    }
    if (value && typeof value === 'object') {
      const next: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value)) {
        next[k] = transform(v);
      }
      return next;
    }
    return value;
  };

  return transform(content) as SiteContent;
}

export async function preparePendingMediaUploads(
  content: SiteContent,
  loadImage: (id: string) => Promise<StoredImageRecord | undefined> = getStoredImage,
): Promise<{
  files: PendingUploadFile[];
  rewrittenContent: SiteContent;
}> {
  const keys = collectIdbKeysFromContent(content);
  const files: PendingUploadFile[] = [];
  const keyMap = new Map<string, string>();

  for (const idbKey of keys) {
    const id = extractIdbImageId(idbKey);
    const record = await loadImage(id);
    if (!record) {
      throw new Error(
        `Uploaded image "${id}" could not be found on this device. Please re-upload it before publishing.`,
      );
    }
    const ext = mimeTypeToExtension(record.mimeType || record.blob.type);
    const filename = `${id}.${ext}`;
    const uplKey = `upl:${filename}`;
    keyMap.set(idbKey, uplKey);
    files.push({
      idbKey,
      uplKey,
      fullRepoPath: `public/uploads/full/${filename}`,
      thumbRepoPath: `public/uploads/thumb/${filename}`,
      fullBlob: record.blob,
      thumbBlob: record.thumbBlob ?? record.blob,
    });
  }

  return {
    files,
    rewrittenContent: rewriteContentImageKeys(content, keyMap),
  };
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}
