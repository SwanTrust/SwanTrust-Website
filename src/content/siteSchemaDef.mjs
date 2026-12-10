import { z } from 'zod';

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
