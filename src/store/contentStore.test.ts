import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_SITE_CONTENT } from '@/content/defaults';
import { parseAndMigrateContent } from '@/content/zodSchema';
import { loadPublishedContent, MAX_SNAPSHOTS } from '@/lib/storage';
import { useContentStore } from './contentStore';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => store.get(key) ?? null,
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(key);
    },
    setItem: (key, value) => {
      store.set(key, value);
    },
  };
}

describe('parseAndMigrateContent (Zod schema + migration fallback)', () => {
  it('validates DEFAULT_SITE_CONTENT cleanly without fallback', () => {
    const result = parseAndMigrateContent(DEFAULT_SITE_CONTENT);
    expect(result.usedFallback).toBe(false);
    expect(result.migrated).toBe(false);
    expect(result.content.settings.trustName).toBe(DEFAULT_SITE_CONTENT.settings.trustName);
  });

  it('migrates legacy v1 camps (image -> photos) and missing sectionOrder', () => {
    const legacy = {
      version: 1,
      settings: {
        trustName: 'SWAN Legacy Test',
        shortName: 'SWAN',
        registrationNumber: '123/2026',
        tagline: 'Tagline',
        phone: '7995979999',
        whatsappNumber: '918309841129',
        whatsappDefaultMessage: 'Hello',
        email: '',
        address: DEFAULT_SITE_CONTENT.settings.address,
        logoImage: DEFAULT_SITE_CONTENT.settings.logoImage,
      },
      camps: [
        {
          id: 'legacy-camp',
          title: 'Legacy Camp',
          venue: 'Legacy Venue',
          location: 'Vijayawada',
          dateDisplay: '10 May 2026',
          isoDate: '2026-05-10',
          timeWindow: '9:00 AM',
          beneficiariesCount: 50,
          beneficiariesDisplay: '50 beneficiaries',
          status: 'completed',
          servicesProvided: ['General medicine'],
          clinicalNotes: 'Notes',
          image: { src: '/images/camps/legacy.jpg', alt: 'Legacy camp' },
        },
      ],
    };

    const result = parseAndMigrateContent(legacy);
    expect(result.usedFallback).toBe(false);
    expect(result.migrated).toBe(true);
    expect(result.content.settings.trustName).toBe('SWAN Legacy Test');
    expect(result.content.camps[0]?.photos).toHaveLength(1);
    expect(result.content.sectionOrder).toEqual(DEFAULT_SITE_CONTENT.sectionOrder);
  });

  it('falls back safely to defaults on corrupt or invalid input', () => {
    expect(parseAndMigrateContent(null).usedFallback).toBe(true);
    expect(parseAndMigrateContent('corrupt-string').usedFallback).toBe(true);
    expect(
      parseAndMigrateContent({
        ...DEFAULT_SITE_CONTENT,
        theme: { ...DEFAULT_SITE_CONTENT.theme, navy: 'not-a-hex' },
      }).usedFallback,
    ).toBe(true);
  });
});

describe('useContentStore draft, publish, snapshots, discard, and import/export', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', {
      value: { localStorage: createMemoryStorage() },
      configurable: true,
      writable: true,
    });
    useContentStore.getState().resetToDefaults();
  });

  it('tracks draft changes independently of published content until published', () => {
    const store = useContentStore.getState();
    store.updateDraft(
      (current) => ({
        ...current,
        settings: { ...current.settings, whatsappNumber: '919999999999' },
      }),
      'contact',
    );

    const afterEdit = useContentStore.getState();
    expect(afterEdit.hasUnsavedChanges).toBe(true);
    expect(afterEdit.draft.settings.whatsappNumber).toBe('919999999999');
    expect(afterEdit.published.settings.whatsappNumber).toBe(
      DEFAULT_SITE_CONTENT.settings.whatsappNumber,
    );

    const publishRes = afterEdit.publishDraft('Updated WhatsApp');
    expect(publishRes.ok).toBe(true);

    const afterPublish = useContentStore.getState();
    expect(afterPublish.hasUnsavedChanges).toBe(false);
    expect(afterPublish.published.settings.whatsappNumber).toBe('919999999999');
    expect(afterPublish.snapshots).toHaveLength(1);
  });

  it('discards draft edits back to published state', () => {
    useContentStore.getState().updateDraft((current) => ({
      ...current,
      hero: { ...current.hero, headline: 'Temporary Draft Headline' },
    }));
    expect(useContentStore.getState().hasUnsavedChanges).toBe(true);

    useContentStore.getState().discardDraft();
    expect(useContentStore.getState().hasUnsavedChanges).toBe(false);
    expect(useContentStore.getState().draft.hero.headline).toBe(DEFAULT_SITE_CONTENT.hero.headline);
  });

  it('caps published snapshots at MAX_SNAPSHOTS (10) and allows restoring into draft', () => {
    for (let i = 1; i <= MAX_SNAPSHOTS + 3; i += 1) {
      useContentStore.getState().updateDraft((current) => ({
        ...current,
        hero: { ...current.hero, headline: `Headline v${String(i)}` },
      }));
      useContentStore.getState().publishDraft(`Release ${String(i)}`);
    }

    const state = useContentStore.getState();
    expect(state.snapshots).toHaveLength(MAX_SNAPSHOTS);
    const oldestKept = state.snapshots[state.snapshots.length - 1];
    expect(oldestKept).toBeDefined();

    if (oldestKept) {
      const restored = state.restoreSnapshot(oldestKept.id);
      expect(restored).toBe(true);
      expect(useContentStore.getState().hasUnsavedChanges).toBe(true);
      expect(useContentStore.getState().draft.hero.headline).toBe(oldestKept.content.hero.headline);
    }
  });

  it('validates exported backup JSON on import', async () => {
    useContentStore.getState().updateDraft((current) => ({
      ...current,
      settings: { ...current.settings, shortName: 'SWAN Exported' },
    }));
    const exported = await useContentStore.getState().buildExportJson(false);
    const validation = useContentStore.getState().validateImportPayload(exported);

    expect(validation.ok).toBe(true);
    if (validation.ok) {
      expect(validation.summary.campsCount).toBe(DEFAULT_SITE_CONTENT.camps.length);
      expect(validation.bundle.content.settings.shortName).toBe('SWAN Exported');
    }

    const badValidation = useContentStore.getState().validateImportPayload('{invalid json');
    expect(badValidation.ok).toBe(false);
  });

  it('persists published admin edits across a simulated public page reload', () => {
    useContentStore.getState().updateDraft(
      (current) => ({
        ...current,
        settings: { ...current.settings, whatsappNumber: '919848012345' },
        hero: { ...current.hero, headline: 'SWAN Trust Verified Reload Headline' },
      }),
      'hero',
    );
    const publishRes = useContentStore.getState().publishDraft('E2E verify');
    expect(publishRes.ok).toBe(true);

    // Simulate a fresh browser load reading from swan.content.v1
    const reloadedPublished = loadPublishedContent();
    expect(reloadedPublished.settings.whatsappNumber).toBe('919848012345');
    expect(reloadedPublished.hero.headline).toBe('SWAN Trust Verified Reload Headline');
  });
});
