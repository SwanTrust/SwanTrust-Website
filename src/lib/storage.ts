import { PUBLISHED_SITE_CONTENT } from '@/content/published';
import type { SectionId, SiteContent } from '@/content/schema';
import { parseAndMigrateContent } from '@/content/zodSchema';

export const STORAGE_KEYS = {
  draft: 'swan.draft.v1',
  draftBase: 'swan.draftBase.v1',
  sectionEdits: 'swan.sectionEdits.v1',
} as const;

export type StorageWriteResult =
  | { ok: true }
  | { ok: false; error: string; isQuotaExceeded: boolean };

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

/**
 * Returns the build-time published site content (from content/site.json).
 * Never overlays from localStorage so every visitor sees the exact same public site.
 */
export function loadPublishedContent(): SiteContent {
  return PUBLISHED_SITE_CONTENT;
}

export function loadDraftContent(fallbackLive: SiteContent): SiteContent {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.draft);
    if (!raw) {
      return fallbackLive;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = parseAndMigrateContent(parsed);
    return result.usedFallback ? fallbackLive : result.content;
  } catch {
    return fallbackLive;
  }
}

export function loadDraftBaseContent(fallbackLive: SiteContent): SiteContent {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.draftBase);
    if (!raw) {
      return fallbackLive;
    }
    const parsed: unknown = JSON.parse(raw);
    const result = parseAndMigrateContent(parsed);
    return result.usedFallback ? fallbackLive : result.content;
  } catch {
    return fallbackLive;
  }
}

export function saveDraftBaseContent(content: SiteContent): void {
  safeWriteJson(STORAGE_KEYS.draftBase, content);
}

export function clearDraftStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEYS.draft);
    window.localStorage.removeItem(STORAGE_KEYS.draftBase);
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
