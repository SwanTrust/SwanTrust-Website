import { create } from 'zustand';
import { CONTENT_SCHEMA_VERSION } from '@/content/defaults';
import { PUBLISHED_SITE_CONTENT } from '@/content/published';
import type { SectionId, SiteContent } from '@/content/schema';
import { parseAndMigrateContent } from '@/content/zodSchema';
import {
  exportAllStoredImages,
  importEmbeddedImages,
  toImageErrorMessage,
  type EmbeddedImagePayload,
} from '@/lib/imageDb';
import {
  clearAllContentStorage,
  clearDraftStorage,
  loadDraftBaseContent,
  loadDraftContent,
  loadPublishedContent,
  loadSectionEdits,
  safeWriteJson,
  saveDraftBaseContent,
  STORAGE_KEYS,
} from '@/lib/storage';

export interface ExportBundle {
  format: 'swan-trust-backup';
  schemaVersion: number;
  exportedAt: string;
  content: SiteContent;
  liveContent?: SiteContent;
  embeddedImages?: Record<string, EmbeddedImagePayload>;
}

export interface ImportSummary {
  schemaVersion: number;
  trustName: string;
  campsCount: number;
  servicesCount: number;
  embeddedImagesCount: number;
  migrated: boolean;
}

export type ImportParseOutcome =
  | {
      ok: true;
      summary: ImportSummary;
      bundle: { content: SiteContent; embeddedImages?: Record<string, EmbeddedImagePayload> };
    }
  | { ok: false; error: string };

export interface RemoteLiveConflict {
  liveContent: SiteContent;
  liveSha: string;
}

interface ContentStoreState {
  published: SiteContent;
  draft: SiteContent;
  draftBase: SiteContent;
  remoteLiveConflict: RemoteLiveConflict | null;
  sectionEditedAt: Partial<Record<SectionId, string>>;
  hasUnsavedChanges: boolean;
  storageError: string | null;
  clearStorageError: () => void;
  updateDraft: (updater: (current: SiteContent) => SiteContent, touchedSection?: SectionId) => void;
  applyPublishedContent: (nextContent: SiteContent) => void;
  syncLiveFromGitHub: (liveContent: SiteContent, liveSha: string) => void;
  keepMyDraftOnConflict: () => void;
  loadLiveIntoDraft: () => void;
  discardDraft: () => void;
  resetToLive: (liveContent?: SiteContent) => void;
  resetToDefaults: () => void;
  buildExportJson: (includeImages: boolean) => Promise<string>;
  validateImportPayload: (rawJson: string) => ImportParseOutcome;
  applyImport: (bundle: {
    content: SiteContent;
    embeddedImages?: Record<string, EmbeddedImagePayload>;
  }) => Promise<
    | {
        ok: true;
        importedImages: number;
        skippedImages: Array<{ name: string; reason: string }>;
      }
    | { ok: false; error: string }
  >;
}

function areEqualContent(a: SiteContent, b: SiteContent): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

const initialPublished = loadPublishedContent();
const initialDraft = loadDraftContent(initialPublished);
const initialDraftBase = loadDraftBaseContent(initialPublished);

export const useContentStore = create<ContentStoreState>((set, get) => ({
  published: initialPublished,
  draft: initialDraft,
  draftBase: initialDraftBase,
  remoteLiveConflict: null,
  sectionEditedAt: loadSectionEdits(),
  hasUnsavedChanges: !areEqualContent(initialDraft, initialPublished),
  storageError: null,

  clearStorageError: () => set({ storageError: null }),

  updateDraft: (updater, touchedSection) => {
    const current = get().draft;
    const hadDraftBefore = get().hasUnsavedChanges;
    const updated = updater(current);
    const now = new Date().toISOString();
    const stamped: SiteContent = {
      ...updated,
      updatedAt: now,
    };

    if (!hadDraftBefore) {
      saveDraftBaseContent(get().published);
    }

    const writeDraft = safeWriteJson(STORAGE_KEYS.draft, stamped);
    const nextEdits = touchedSection
      ? { ...get().sectionEditedAt, [touchedSection]: now }
      : get().sectionEditedAt;

    if (touchedSection) {
      safeWriteJson(STORAGE_KEYS.sectionEdits, nextEdits);
    }

    set({
      draft: stamped,
      draftBase: hadDraftBefore ? get().draftBase : get().published,
      sectionEditedAt: nextEdits,
      hasUnsavedChanges: !areEqualContent(stamped, get().published),
      storageError: writeDraft.ok ? null : writeDraft.error,
    });
  },

  applyPublishedContent: (nextContent) => {
    clearDraftStorage();
    set({
      published: nextContent,
      draft: nextContent,
      draftBase: nextContent,
      remoteLiveConflict: null,
      hasUnsavedChanges: false,
      storageError: null,
    });
  },

  syncLiveFromGitHub: (liveContent, liveSha) => {
    const { hasUnsavedChanges, draft, draftBase } = get();
    if (!hasUnsavedChanges) {
      set({
        published: liveContent,
        draft: liveContent,
        draftBase: liveContent,
        remoteLiveConflict: null,
        hasUnsavedChanges: false,
      });
      return;
    }

    if (areEqualContent(liveContent, draft)) {
      clearDraftStorage();
      set({
        published: liveContent,
        draft: liveContent,
        draftBase: liveContent,
        remoteLiveConflict: null,
        hasUnsavedChanges: false,
      });
      return;
    }

    if (!areEqualContent(liveContent, draftBase)) {
      set({
        published: liveContent,
        remoteLiveConflict: { liveContent, liveSha },
        hasUnsavedChanges: true,
      });
      return;
    }

    set({
      published: liveContent,
      hasUnsavedChanges: !areEqualContent(draft, liveContent),
    });
  },

  keepMyDraftOnConflict: () => {
    const conflict = get().remoteLiveConflict;
    if (!conflict) return;
    saveDraftBaseContent(conflict.liveContent);
    set({
      draftBase: conflict.liveContent,
      remoteLiveConflict: null,
    });
  },

  loadLiveIntoDraft: () => {
    const live = get().remoteLiveConflict?.liveContent ?? get().published;
    clearDraftStorage();
    set({
      published: live,
      draft: live,
      draftBase: live,
      remoteLiveConflict: null,
      hasUnsavedChanges: false,
      storageError: null,
    });
  },

  discardDraft: () => {
    clearDraftStorage();
    const currentPublished = get().published;
    set({
      draft: currentPublished,
      draftBase: currentPublished,
      remoteLiveConflict: null,
      hasUnsavedChanges: false,
      storageError: null,
    });
  },

  resetToLive: (liveContent) => {
    const target = liveContent ?? get().published;
    clearDraftStorage();
    set({
      published: target,
      draft: target,
      draftBase: target,
      remoteLiveConflict: null,
      hasUnsavedChanges: false,
      storageError: null,
    });
  },

  resetToDefaults: () => {
    clearAllContentStorage();
    set({
      published: PUBLISHED_SITE_CONTENT,
      draft: PUBLISHED_SITE_CONTENT,
      draftBase: PUBLISHED_SITE_CONTENT,
      remoteLiveConflict: null,
      sectionEditedAt: {},
      hasUnsavedChanges: false,
      storageError: null,
    });
  },

  buildExportJson: async (includeImages) => {
    const bundle: ExportBundle = {
      format: 'swan-trust-backup',
      schemaVersion: CONTENT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      content: get().draft,
      liveContent: get().published,
    };
    if (includeImages) {
      bundle.embeddedImages = await exportAllStoredImages();
    }
    return JSON.stringify(bundle, null, 2);
  },

  validateImportPayload: (rawJson) => {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        return { ok: false, error: 'Invalid backup file: expected a JSON object.' };
      }

      const record = parsed as Record<string, unknown>;
      const rawContent = 'content' in record ? record.content : record;
      const result = parseAndMigrateContent(rawContent);
      if (result.usedFallback) {
        return {
          ok: false,
          error: 'Backup content failed schema validation and could not be imported.',
        };
      }

      const embeddedImages =
        'embeddedImages' in record &&
        typeof record.embeddedImages === 'object' &&
        record.embeddedImages !== null &&
        !Array.isArray(record.embeddedImages)
          ? (record.embeddedImages as Record<string, EmbeddedImagePayload>)
          : undefined;

      const summary: ImportSummary = {
        schemaVersion: result.content.version,
        trustName: result.content.settings.trustName,
        campsCount: result.content.camps.length,
        servicesCount: result.content.services.length,
        embeddedImagesCount: embeddedImages ? Object.keys(embeddedImages).length : 0,
        migrated: result.migrated,
      };

      return {
        ok: true,
        summary,
        bundle: { content: result.content, embeddedImages },
      };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  },

  applyImport: async (bundle) => {
    try {
      let importedImages = 0;
      let skippedImages: Array<{ name: string; reason: string }> = [];
      if (bundle.embeddedImages) {
        const imageOutcome = await importEmbeddedImages(bundle.embeddedImages);
        importedImages = imageOutcome.importedCount;
        skippedImages = imageOutcome.skipped;
      }
      const nextContent: SiteContent = {
        ...bundle.content,
        updatedAt: new Date().toISOString(),
      };
      if (!get().hasUnsavedChanges) {
        saveDraftBaseContent(get().published);
      }
      const writeDraft = safeWriteJson(STORAGE_KEYS.draft, nextContent);
      if (!writeDraft.ok) {
        set({ storageError: writeDraft.error });
        return { ok: false, error: writeDraft.error };
      }
      set({
        draft: nextContent,
        draftBase: get().hasUnsavedChanges ? get().draftBase : get().published,
        hasUnsavedChanges: !areEqualContent(nextContent, get().published),
        storageError: null,
      });
      return { ok: true, importedImages, skippedImages };
    } catch (error) {
      return { ok: false, error: toImageErrorMessage(error) };
    }
  },
}));
