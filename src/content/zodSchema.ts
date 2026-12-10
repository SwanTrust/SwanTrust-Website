import { z } from 'zod';
import { CONTENT_SCHEMA_VERSION, DEFAULT_SITE_CONTENT } from './defaults';
import type { SectionId, SiteContent } from './schema';

export const sectionIdSchema = z.enum([
  'hero',
  'moments',
  'stats',
  'about',
  'founders',
  'services',
  'camps',
  'outreach',
  'testimonials',
  'gallery',
  'getInvolved',
  'contact',
]);

const imageAssetSchema = z.object({
  src: z.string(),
  alt: z.string(),
  caption: z.string().optional(),
});

const addressInfoSchema = z.object({
  line1: z.string(),
  city: z.string(),
  postalCode: z.string(),
  state: z.string(),
  country: z.string(),
});

const socialLinkSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  url: z.string(),
});

const siteSettingsSchema = z.object({
  trustName: z.string().min(1),
  shortName: z.string().min(1),
  registrationNumber: z.string().min(1),
  tagline: z.string(),
  phone: z.string(),
  whatsappNumber: z.string(),
  whatsappDefaultMessage: z.string(),
  email: z.string(),
  googleMapsUrl: z.string(),
  socialLinks: z.array(socialLinkSchema),
  navCtaLabel: z.string().min(1),
  navCtaTarget: sectionIdSchema,
  address: addressInfoSchema,
  logoImage: imageAssetSchema,
});

const hexColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

const themeSettingsSchema = z.object({
  ink: hexColorSchema,
  navy: hexColorSchema,
  leaf: hexColorSchema,
  sky: hexColorSchema,
  mist: hexColorSchema,
  paper: hexColorSchema,
  line: hexColorSchema,
  midnight: hexColorSchema.optional(),
  darkGold: hexColorSchema.optional(),
  ctaText: hexColorSchema.optional(),
  ctaHoverBg: hexColorSchema.optional(),
  ctaHoverText: hexColorSchema.optional(),
  headingFont: z.enum(['fraunces', 'lora', 'serif']),
  bodyFont: z.enum(['public-sans', 'inter', 'system-sans']),
});

const navItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  targetSectionId: sectionIdSchema,
  visible: z.boolean(),
  order: z.number(),
});

const sectionConfigSchema = z.object({
  id: sectionIdSchema,
  label: z.string().min(1),
  visible: z.boolean(),
  order: z.number(),
});

const heroContentSchema = z.object({
  headline: z.string().min(1),
  subheadline: z.string(),
  primaryCtaLabel: z.string().min(1),
  primaryCtaTarget: sectionIdSchema,
  secondaryCtaLabel: z.string().min(1),
  secondaryCtaTarget: sectionIdSchema,
  highlightNote: z.string(),
  scrollCueLabel: z.string(),
  image: imageAssetSchema,
});

const impactStatSchema = z.object({
  id: z.string().min(1),
  value: z.string(),
  numericValue: z.number().optional(),
  suffix: z.string().optional(),
  label: z.string().min(1),
  detail: z.string(),
});

const aboutContentSchema = z.object({
  heading: z.string().min(1),
  summary: z.string(),
  belief: z.string(),
  missionHeading: z.string(),
  missionStatement: z.string(),
  visionHeading: z.string(),
  visionQuote: z.string(),
  pillars: z.array(
    z.object({
      id: z.string().min(1),
      title: z.string(),
      description: z.string(),
    }),
  ),
});

const founderProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  role: z.string(),
  credentials: z.string(),
  bio: z.string(),
  highlights: z.array(z.string()),
  visionQuote: z.string().optional(),
});

const serviceItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.enum(['medical', 'awareness', 'relief', 'seasonal', 'education']),
  iconName: z.enum([
    'stethoscope',
    'book-open',
    'heart-handshake',
    'sun',
    'cloud-snow',
    'graduation-cap',
    'heart-pulse',
    'pill',
    'droplets',
    'shield-plus',
    'users',
    'utensils',
  ]),
  summary: z.string(),
  details: z.string(),
  featuredNote: z.string().optional(),
});

const campRecordSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  venue: z.string().min(1),
  location: z.string(),
  dateDisplay: z.string(),
  isoDate: z.string().nullable(),
  timeWindow: z.string(),
  beneficiariesCount: z.number().nullable(),
  beneficiariesDisplay: z.string(),
  status: z.enum(['completed', 'upcoming', 'tba']),
  servicesProvided: z.array(z.string()),
  clinicalNotes: z.string(),
  published: z.boolean(),
  photos: z.array(imageAssetSchema),
});

const outreachPartnerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  location: z.string(),
  category: z.enum(['school', 'college', 'association']),
  focus: z.string(),
});

const testimonialItemSchema = z.object({
  id: z.string().min(1),
  quote: z.string().min(1),
  attribution: z.string().min(1),
  context: z.string(),
  campRefId: z.string().optional(),
  isSample: z.boolean(),
  consentNote: z.string(),
});

const galleryItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  caption: z.string(),
  category: z.enum(['camps', 'relief', 'awareness', 'seasonal']),
  dateLabel: z.string(),
  image: imageAssetSchema,
});

const momentStripItemSchema = z.object({
  id: z.string().min(1),
  caption: z.string(),
  image: imageAssetSchema,
});

const momentsSectionSchema = z.object({
  heading: z.string(),
  subtitle: z.string(),
  speed: z.enum(['slow', 'normal', 'fast']).default('normal'),
  direction: z.enum(['left', 'right']).default('left'),
  items: z.array(momentStripItemSchema),
});

export const siteContentSchema = z.object({
  version: z.number(),
  updatedAt: z.string(),
  settings: siteSettingsSchema,
  theme: themeSettingsSchema,
  navigation: z.array(navItemSchema),
  sectionOrder: z.array(sectionIdSchema),
  sections: z.array(sectionConfigSchema),
  hero: heroContentSchema,
  moments: momentsSectionSchema,
  statsSection: z.object({
    heading: z.string(),
    statementTitle: z.string(),
    statementBody: z.string(),
  }),
  stats: z.array(impactStatSchema),
  about: aboutContentSchema,
  foundersSection: z.object({
    heading: z.string(),
    intro: z.string(),
  }),
  founders: z.array(founderProfileSchema),
  servicesSection: z.object({
    heading: z.string(),
    intro: z.string(),
  }),
  services: z.array(serviceItemSchema),
  campsSection: z.object({
    heading: z.string(),
    intro: z.string(),
    readStoryLabel: z.string(),
    tbaLabel: z.string(),
    homeLimit: z.number().int().min(1).max(6).default(3),
    viewAllLabel: z.string().default('View all camps'),
  }),
  camps: z.array(campRecordSchema),
  outreachSection: z.object({
    heading: z.string(),
    intro: z.string(),
    institutionsHeading: z.string(),
    associationsHeading: z.string(),
  }),
  outreach: z.array(outreachPartnerSchema),
  testimonialsSection: z.object({
    heading: z.string(),
    intro: z.string(),
  }),
  testimonials: z.array(testimonialItemSchema),
  gallerySection: z.object({
    heading: z.string(),
    intro: z.string(),
    emptyTitle: z.string(),
    emptyDescription: z.string(),
  }),
  gallery: z.array(galleryItemSchema),
  getInvolved: z.object({
    heading: z.string(),
    intro: z.string(),
    onlineGivingNote: z.string(),
    ways: z.array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        description: z.string(),
        actionLabel: z.string().min(1),
        whatsappPrefill: z.string(),
      }),
    ),
  }),
  contact: z.object({
    heading: z.string(),
    intro: z.string(),
    friendlyLine: z.string(),
    officeHours: z.string(),
    mapsLabel: z.string(),
    enquiryPrompt: z.string(),
    volunteerPrompt: z.string(),
    formHeading: z.string(),
    formSubmitLabel: z.string(),
    confirmationTitle: z.string(),
    confirmationBody: z.string(),
    popupFallbackLabel: z.string(),
  }),
  footer: z.object({
    summary: z.string(),
    registrationLine: z.string(),
    copyrightLine: z.string(),
    copyrightHolder: z.string(),
    quickLinks: z.array(
      z.object({
        id: z.string().min(1),
        label: z.string().min(1),
        targetSectionId: sectionIdSchema,
      }),
    ),
  }),
  seo: z.object({
    title: z.string(),
    description: z.string(),
    ogTitle: z.string(),
    ogDescription: z.string(),
    ogImage: imageAssetSchema,
  }),
});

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
