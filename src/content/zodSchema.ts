import { CONTENT_SCHEMA_VERSION, DEFAULT_SITE_CONTENT } from './defaults';
import type { SectionId, SiteContent } from './schema';
import { applySwanUpiV10Defaults, sectionIdSchema, siteContentSchema } from './siteSchemaDef.mjs';

export { sectionIdSchema, siteContentSchema };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeRecord<T extends object>(defaults: T, incoming: unknown): T {
  if (!isRecord(incoming)) {
    return defaults;
  }
  return { ...defaults, ...(incoming as Partial<T>) };
}

const LEGACY_CAMP_IMAGE_MAP: Record<string, string> = {
  '/images/camps/thadigadapa-2026-06.jpg': '/images/gallery/kodanda ramalayam.jpeg',
  '/images/camps/manthena-2026-07.jpg': '/images/gallery/manthena village.jpeg',
  '/images/camps/penamanuru-upcoming.jpg': '/images/gallery/zphs penamaluru.jpeg',
};

function isPlaceholderZeroPhone(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  const digits = value.replace(/\D/g, '');
  return digits.length === 0 || /^0+$/.test(digits) || /^910+$/.test(digits);
}

function fixPenamaluruSpelling(text: string): string {
  return text.replace(/Penamanuru/g, 'Penamaluru').replace(/penamanuru/g, 'penamaluru');
}

function migrateLegacyCamps(rawCamps: unknown, migrateV8: boolean): unknown {
  if (!Array.isArray(rawCamps)) {
    return DEFAULT_SITE_CONTENT.camps;
  }
  return rawCamps.map((entry: unknown): unknown => {
    if (!isRecord(entry)) return entry;
    const withPublished =
      typeof entry.published === 'boolean' ? entry : { ...entry, published: true };
    const rawPhotos = Array.isArray(withPublished.photos)
      ? withPublished.photos
      : isRecord(withPublished.image)
        ? [withPublished.image]
        : [];

    if (!migrateV8) {
      return { ...withPublished, photos: rawPhotos };
    }

    const updatedPhotos = rawPhotos.map((photo: unknown): unknown => {
      if (!isRecord(photo)) return photo;
      const src =
        typeof photo.src === 'string' ? (LEGACY_CAMP_IMAGE_MAP[photo.src] ?? photo.src) : '';
      const alt = typeof photo.alt === 'string' ? fixPenamaluruSpelling(photo.alt) : photo.alt;
      const caption =
        typeof photo.caption === 'string' ? fixPenamaluruSpelling(photo.caption) : photo.caption;
      return {
        ...photo,
        src,
        alt:
          alt === 'Upcoming medical camp location at ZPHS Penamaluru' &&
          src === '/images/gallery/zphs penamaluru.jpeg'
            ? 'Medical camp team at ZPHS Penamaluru'
            : alt,
        ...(caption !== undefined ? { caption } : {}),
      };
    });

    return {
      ...withPublished,
      id:
        typeof withPublished.id === 'string'
          ? fixPenamaluruSpelling(withPublished.id)
          : withPublished.id,
      title:
        typeof withPublished.title === 'string'
          ? fixPenamaluruSpelling(withPublished.title)
          : withPublished.title,
      venue:
        typeof withPublished.venue === 'string'
          ? fixPenamaluruSpelling(withPublished.venue)
          : withPublished.venue,
      location:
        typeof withPublished.location === 'string'
          ? fixPenamaluruSpelling(withPublished.location)
          : withPublished.location,
      photos: updatedPhotos,
    };
  });
}

function migrateSectionOrder(rawOrder: unknown, rawSections: unknown): SectionId[] {
  if (Array.isArray(rawOrder) && rawOrder.length > 0) {
    return rawOrder as SectionId[];
  }
  if (Array.isArray(rawSections)) {
    const parsed = rawSections
      .filter(
        (item): item is { id: SectionId; order: number } =>
          isRecord(item) && typeof item.id === 'string',
      )
      .sort(
        (a, b) =>
          (typeof a.order === 'number' ? a.order : 0) - (typeof b.order === 'number' ? b.order : 0),
      )
      .map((item) => item.id);
    if (parsed.length > 0) return parsed;
  }
  return DEFAULT_SITE_CONTENT.sectionOrder;
}

export interface ContentParseResult {
  content: SiteContent;
  migrated: boolean;
  usedFallback: boolean;
}

export function parseAndMigrateContent(raw: unknown): ContentParseResult {
  if (!isRecord(raw)) {
    return { content: DEFAULT_SITE_CONTENT, migrated: false, usedFallback: true };
  }

  const versionNum = typeof raw.version === 'number' ? raw.version : 0;
  let needsMigration = versionNum < CONTENT_SCHEMA_VERSION;
  const mergedSettings = mergeRecord(DEFAULT_SITE_CONTENT.settings, raw.settings);
  if (isPlaceholderZeroPhone(mergedSettings.phone)) {
    mergedSettings.phone = DEFAULT_SITE_CONTENT.settings.phone;
    needsMigration = true;
  }
  if (
    isPlaceholderZeroPhone(mergedSettings.whatsappNumber) ||
    (versionNum < 6 && mergedSettings.whatsappNumber === '918309841129')
  ) {
    mergedSettings.whatsappNumber = DEFAULT_SITE_CONTENT.settings.whatsappNumber;
    needsMigration = true;
  }

  let migratedOrder = migrateSectionOrder(raw.sectionOrder, raw.sections);
  let migratedSections = Array.isArray(raw.sections)
    ? (raw.sections as Array<Record<string, unknown>>)
    : DEFAULT_SITE_CONTENT.sections;

  if (versionNum < 7 && Array.isArray(raw.sectionOrder)) {
    const hasMomentsInOrder = migratedOrder.includes('moments');
    if (!hasMomentsInOrder) {
      migratedOrder = migratedOrder.includes('stats')
        ? migratedOrder.map((id) => (id === 'stats' ? 'moments' : id))
        : [
            migratedOrder[0] ?? 'hero',
            'moments',
            ...migratedOrder.slice(1).filter((id) => id !== 'moments'),
          ];
    }
    if (Array.isArray(raw.sections)) {
      const nextSections = (raw.sections as Array<Record<string, unknown>>).map((sec) =>
        sec.id === 'stats' ? { ...sec, visible: false } : sec,
      );
      if (!nextSections.some((sec) => sec.id === 'moments')) {
        nextSections.splice(1, 0, {
          id: 'moments',
          label: 'Moments of care',
          visible: true,
          order: 2,
        });
      }
      migratedSections = nextSections;
    }
  }

  if (versionNum < 10 || !isRecord(raw.swanUpi)) {
    const v10Defaults = applySwanUpiV10Defaults({
      sectionOrder: migratedOrder,
      sections: migratedSections,
      ...(isRecord(raw.swanUpi) ? { swanUpi: raw.swanUpi } : {}),
    }) as {
      sectionOrder: SectionId[];
      sections: Array<Record<string, unknown>>;
    };
    migratedOrder = v10Defaults.sectionOrder;
    migratedSections = v10Defaults.sections;
    if (!isRecord(raw.swanUpi)) {
      needsMigration = true;
    }
  }

  const migrateV8 = versionNum < 8;
  const migrateV9 = versionNum < 9;
  const legacyGalleryImageMap: Record<string, string> = {
    '/images/gallery/flood-relief-vijayawada-2024.jpg': '/images/gallery/flood relief.webp',
    '/images/gallery/school-health-awareness.jpg': '/images/gallery/school hygine.webp',
    '/images/gallery/summer-buttermilk-drive.jpg': '/images/gallery/hydration.webp',
    '/images/gallery/winter-blanket-drive.jpg': '/images/gallery/winter (1).webp',
  };
  const migratedGallery =
    migrateV9 && Array.isArray(raw.gallery)
      ? raw.gallery.map((item: unknown): unknown => {
          if (!isRecord(item) || !isRecord(item.image)) return item;
          const src =
            typeof item.image.src === 'string'
              ? (legacyGalleryImageMap[item.image.src] ?? item.image.src)
              : '';
          return {
            ...item,
            image: { ...item.image, src },
          };
        })
      : raw.gallery;
  const migratedStats =
    migrateV8 && Array.isArray(raw.stats)
      ? raw.stats.map((item: unknown): unknown =>
          isRecord(item) && typeof item.detail === 'string'
            ? { ...item, detail: fixPenamaluruSpelling(item.detail) }
            : item,
        )
      : raw.stats;

  const candidate: Record<string, unknown> = {
    ...DEFAULT_SITE_CONTENT,
    ...raw,
    version: CONTENT_SCHEMA_VERSION,
    settings: mergedSettings,
    theme: mergeRecord(DEFAULT_SITE_CONTENT.theme, raw.theme),
    hero: mergeRecord(DEFAULT_SITE_CONTENT.hero, raw.hero),
    moments: mergeRecord(DEFAULT_SITE_CONTENT.moments, raw.moments),
    statsSection: mergeRecord(DEFAULT_SITE_CONTENT.statsSection, raw.statsSection),
    ...(migratedStats !== undefined ? { stats: migratedStats } : {}),
    about: mergeRecord(DEFAULT_SITE_CONTENT.about, raw.about),
    foundersSection: mergeRecord(DEFAULT_SITE_CONTENT.foundersSection, raw.foundersSection),
    servicesSection: mergeRecord(DEFAULT_SITE_CONTENT.servicesSection, raw.servicesSection),
    campsSection: mergeRecord(DEFAULT_SITE_CONTENT.campsSection, raw.campsSection),
    camps: migrateLegacyCamps(raw.camps, migrateV8),
    outreachSection: mergeRecord(DEFAULT_SITE_CONTENT.outreachSection, raw.outreachSection),
    testimonialsSection: mergeRecord(
      DEFAULT_SITE_CONTENT.testimonialsSection,
      raw.testimonialsSection,
    ),
    gallerySection: mergeRecord(DEFAULT_SITE_CONTENT.gallerySection, raw.gallerySection),
    ...(migratedGallery !== undefined ? { gallery: migratedGallery } : {}),
    getInvolved: mergeRecord(DEFAULT_SITE_CONTENT.getInvolved, raw.getInvolved),
    swanUpi: {
      ...mergeRecord(DEFAULT_SITE_CONTENT.swanUpi, raw.swanUpi),
      qrImage: mergeRecord(
        DEFAULT_SITE_CONTENT.swanUpi.qrImage,
        isRecord(raw.swanUpi) ? raw.swanUpi.qrImage : undefined,
      ),
    },
    contact: mergeRecord(DEFAULT_SITE_CONTENT.contact, raw.contact),
    footer: mergeRecord(DEFAULT_SITE_CONTENT.footer, raw.footer),
    seo: mergeRecord(DEFAULT_SITE_CONTENT.seo, raw.seo),
    sectionOrder: migratedOrder,
    sections: migratedSections,
  };

  if (Array.isArray(raw.navigation)) {
    candidate.navigation = raw.navigation.map((item: unknown, idx: number): unknown =>
      isRecord(item) ? { order: idx + 1, ...item } : item,
    );
  }

  const validated = siteContentSchema.safeParse(candidate);
  if (!validated.success) {
    return { content: DEFAULT_SITE_CONTENT, migrated: false, usedFallback: true };
  }

  return {
    content: validated.data,
    migrated: needsMigration,
    usedFallback: false,
  };
}
