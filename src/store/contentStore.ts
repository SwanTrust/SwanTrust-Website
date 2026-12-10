import { create } from 'zustand';
import { CONTENT_SCHEMA_VERSION, DEFAULT_SITE_CONTENT } from '@/content/defaults';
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
  loadDraftContent,
  loadPublishedContent,
  loadSectionEdits,
  loadSnapshots,
  MAX_SNAPSHOTS,
  safeWriteJson,
  STORAGE_KEYS,
  type ContentSnapshot,
} from '@/lib/storage';

export interface ExportBundle {
  format: 'swan-trust-backup';
  schemaVersion: number;
  exportedAt: string;
  content: SiteContent;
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

interface ContentStoreState {
  published: SiteContent;
  draft: SiteContent;
  snapshots: ContentSnapshot[];
  sectionEditedAt: Partial<Record<SectionId, string>>;
  hasUnsavedChanges: boolean;
  storageError: string | null;
  clearStorageError: () => void;
  updateDraft: (updater: (current: SiteContent) => SiteContent, touchedSection?: SectionId) => void;
  publishDraft: (note?: string) => { ok: boolean; error?: string };
  discardDraft: () => void;
  restoreSnapshot: (snapshotId: string) => boolean;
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

export const useContentStore = create<ContentStoreState>((set, get) => ({
  published: initialPublished,
  draft: initialDraft,
  snapshots: loadSnapshots(),
  sectionEditedAt: loadSectionEdits(),
  hasUnsavedChanges: !areEqualContent(initialDraft, initialPublished),
  storageError: null,

  clearStorageError: () => set({ storageError: null }),

  updateDraft: (updater, touchedSection) => {
    const current = get().draft;
    const updated = updater(current);
    const now = new Date().toISOString();
    const stamped: SiteContent = {
      ...updated,
      updatedAt: now,
    };

    const writeDraft = safeWriteJson(STORAGE_KEYS.draft, stamped);
    const nextEdits = touchedSection
      ? { ...get().sectionEditedAt, [touchedSection]: now }
      : get().sectionEditedAt;

    if (touchedSection) {
      safeWriteJson(STORAGE_KEYS.sectionEdits, nextEdits);
    }

    set({
      draft: stamped,
      sectionEditedAt: nextEdits,
      hasUnsavedChanges: !areEqualContent(stamped, get().published),
      storageError: writeDraft.ok ? null : writeDraft.error,
    });
  },

  publishDraft: (note = 'Published update') => {
    const { draft, published, snapshots } = get();
    const parsed = parseAndMigrateContent(draft);
    if (parsed.usedFallback) {
      return { ok: false, error: 'Draft failed schema validation and cannot be published.' };
    }

    const now = new Date().toISOString();
    const toPublish: SiteContent = { ...parsed.content, updatedAt: now };
    const publishWrite = safeWriteJson(STORAGE_KEYS.published, toPublish);
    if (!publishWrite.ok) {
      set({ storageError: publishWrite.error });
      return { ok: false, error: publishWrite.error };
    }

    const snapshot: ContentSnapshot = {
      id: `snap-${String(Date.now())}`,
      publishedAt: now,
      note,
      content: published,
    };
    const nextSnapshots = [snapshot, ...snapshots].slice(0, MAX_SNAPSHOTS);
    const snapWrite = safeWriteJson(STORAGE_KEYS.snapshots, nextSnapshots);
    clearDraftStorage();

    set({
      published: toPublish,
      draft: toPublish,
      snapshots: nextSnapshots,
      hasUnsavedChanges: false,
      storageError: snapWrite.ok ? null : snapWrite.error,
    });
    return { ok: true };
  },

  discardDraft: () => {
    clearDraftStorage();
    const currentPublished = get().published;
    set({
      draft: currentPublished,
      hasUnsavedChanges: false,
      storageError: null,
    });
  },

  restoreSnapshot: (snapshotId) => {
    const target = get().snapshots.find((item) => item.id === snapshotId);
    if (!target) {
      return false;
    }
    const restored: SiteContent = {
      ...target.content,
      updatedAt: new Date().toISOString(),
    };
    const writeDraft = safeWriteJson(STORAGE_KEYS.draft, restored);
    set({
      draft: restored,
      hasUnsavedChanges: !areEqualContent(restored, get().published),
      storageError: writeDraft.ok ? null : writeDraft.error,
    });
    return true;
  },

  resetToDefaults: () => {
    clearAllContentStorage();
    set({
      published: DEFAULT_SITE_CONTENT,
      draft: DEFAULT_SITE_CONTENT,
      snapshots: [],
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
      const writeDraft = safeWriteJson(STORAGE_KEYS.draft, nextContent);
      if (!writeDraft.ok) {
        set({ storageError: writeDraft.error });
        return { ok: false, error: writeDraft.error };
      }
      set({
        draft: nextContent,
        hasUnsavedChanges: !areEqualContent(nextContent, get().published),
        storageError: null,
      });
      return { ok: true, importedImages, skippedImages };
    } catch (error) {
      return { ok: false, error: toImageErrorMessage(error) };
    }
  },
}));
