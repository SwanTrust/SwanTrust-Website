import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import type { SectionId, SiteContent } from '@/content/schema';
import { parseAndMigrateContent } from '@/content/zodSchema';

export const STORAGE_KEYS = {
  published: 'swan.content.v1',
  draft: 'swan.draft.v1',
  snapshots: 'swan.snapshots.v1',
  sectionEdits: 'swan.sectionEdits.v1',
} as const;

export const MAX_SNAPSHOTS = 10;

export interface ContentSnapshot {
  id: string;
  publishedAt: string;
  note: string;
  content: SiteContent;
}

export type StorageWriteResult =
  { ok: true } | { ok: false; error: string; isQuotaExceeded: boolean };

function isQuotaError(error: unknown): boolean {
  if (error instanceof DOMException) {
    return error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED';
  }
  return false;
}

export function safeWriteJson(key: string, value: unknown): StorageWriteResult {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    if (isQuotaError(error)) {
      return {
        ok: false,
        isQuotaExceeded: true,
        error:
          'Browser storage quota is full. Export a backup or remove unused media before saving.',
      };
    }
    return {
      ok: false,
      isQuotaExceeded: false,
      error: 'Could not write to browser storage in this context.',
    };
  }
}

export function loadPublishedContent(): SiteContent {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.published);
    if (!raw) {
      return DEFAULT_SITE_CONTENT;
    }
    const parsed: unknown = JSON.parse(raw);
    return parseAndMigrateContent(parsed).content;
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export function loadDraftContent(fallbackPublished: SiteContent): SiteContent {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.draft);
    if (!raw) {
      return fallbackPublished;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = parseAndMigrateContent(parsed);
    return result.usedFallback ? fallbackPublished : result.content;
  } catch {
    return fallbackPublished;
  }
}

export function clearDraftStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.draft);
  } catch {
    // Ignore storage removal errors in restricted browser contexts.
  }
}

export function clearAllContentStorage(): void {
  try {
    Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore storage removal errors in restricted browser contexts.
  }
}

export function loadSnapshots(): ContentSnapshot[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.snapshots);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: ContentSnapshot[] = [];
    for (const entry of parsed) {
      if (
        typeof entry === 'object' &&
        entry !== null &&
        'id' in entry &&
        'publishedAt' in entry &&
        'content' in entry
      ) {
        const record = entry as {
          id: unknown;
          publishedAt: unknown;
          note?: unknown;
          content: unknown;
        };
        if (typeof record.id === 'string' && typeof record.publishedAt === 'string') {
          const parsedContent = parseAndMigrateContent(record.content);
          if (!parsedContent.usedFallback) {
            valid.push({
              id: record.id,
              publishedAt: record.publishedAt,
              note: typeof record.note === 'string' ? record.note : 'Published snapshot',
              content: parsedContent.content,
            });
          }
        }
      }
    }
    return valid.slice(0, MAX_SNAPSHOTS);
  } catch {
    return [];
  }
}

export function loadSectionEdits(): Partial<Record<SectionId, string>> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.sectionEdits);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return {};
    }
    const result: Partial<Record<SectionId, string>> = {};
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === 'string') {
        result[key as SectionId] = value;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function getLocalStorageBytesUsed(): number {
  try {
    let total = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      const value = window.localStorage.getItem(key) ?? '';
      total += (key.length + value.length) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}
