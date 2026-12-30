export type SectionId =
  | 'hero'
  | 'moments'
  | 'stats'
  | 'about'
  | 'founders'
  | 'services'
  | 'camps'
  | 'outreach'
  | 'testimonials'
  | 'gallery'
  | 'getInvolved'
  | 'swanUpi'
  | 'contact';

export interface ImageAsset {
  src: string;
  alt: string;
  caption?: string;
}

export interface AddressInfo {
  line1: string;
  city: string;
  postalCode: string;
  state: string;
  country: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface SiteSettings {
  trustName: string;
  shortName: string;
  registrationNumber: string;
  tagline: string;
  phone: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  email: string;
  googleMapsUrl: string;
  socialLinks: SocialLink[];
  navCtaLabel: string;
  navCtaTarget: SectionId;
  address: AddressInfo;
  logoImage: ImageAsset;
}

export type HeadingFontChoice = 'fraunces' | 'lora' | 'serif';
export type BodyFontChoice = 'public-sans' | 'inter' | 'system-sans';

export interface ThemeSettings {
  ink: string;
  navy: string;
  leaf: string;
  sky: string;
  mist: string;
  paper: string;
  line: string;
  midnight?: string;
  darkGold?: string;
  ctaText?: string;
  ctaHoverBg?: string;
  ctaHoverText?: string;
  headingFont: HeadingFontChoice;
  bodyFont: BodyFontChoice;
}

export interface NavItem {
  id: string;
  label: string;
  targetSectionId: SectionId;
  visible: boolean;
  order: number;
}

export interface SectionConfig {
  id: SectionId;
  label: string;
  visible: boolean;
  order: number;
}

export interface HeroContent {
  headline: string;
  subheadline: string;
  primaryCtaLabel: string;
  primaryCtaTarget: SectionId;
  secondaryCtaLabel: string;
  secondaryCtaTarget: SectionId;
  highlightNote: string;
  scrollCueLabel: string;
  image: ImageAsset;
}

export type MomentsSpeed = 'slow' | 'normal' | 'fast';
export type MomentsDirection = 'left' | 'right';

export interface MomentStripItem {
  id: string;
  caption: string;
  image: ImageAsset;
}

export interface MomentsSectionContent {
  heading: string;
  subtitle: string;
  speed: MomentsSpeed;
  direction: MomentsDirection;
  items: MomentStripItem[];
}

export interface ImpactStat {
  id: string;
  value: string;
  numericValue?: number;
  suffix?: string;
  label: string;
  detail: string;
}

export interface ImpactSectionContent {
  heading: string;
  statementTitle: string;
  statementBody: string;
}

export interface FoundersSectionContent {
  heading: string;
  intro: string;
}

export interface AboutPillar {
  id: string;
  title: string;
  description: string;
}

export interface AboutContent {
  heading: string;
  summary: string;
  belief: string;
  missionHeading: string;
  missionStatement: string;
  visionHeading: string;
  visionQuote: string;
  pillars: AboutPillar[];
}

export interface FounderProfile {
  id: string;
  name: string;
  role: string;
  credentials: string;
  bio: string;
  highlights: string[];
  visionQuote?: string;
}

export type ServiceCategory = 'medical' | 'awareness' | 'relief' | 'seasonal' | 'education';

export type ServiceIconName =
  | 'stethoscope'
  | 'book-open'
  | 'heart-handshake'
  | 'sun'
  | 'cloud-snow'
  | 'graduation-cap'
  | 'heart-pulse'
  | 'pill'
  | 'droplets'
  | 'shield-plus'
  | 'users'
  | 'utensils';

export interface ServicesSectionContent {
  heading: string;
  intro: string;
}

export interface CampsSectionContent {
  heading: string;
  intro: string;
  readStoryLabel: string;
  tbaLabel: string;
  homeLimit: number;
  viewAllLabel: string;
}

export interface OutreachSectionContent {
  heading: string;
  intro: string;
  institutionsHeading: string;
  associationsHeading: string;
}

export interface TestimonialsSectionContent {
  heading: string;
  intro: string;
}

export interface GallerySectionContent {
  heading: string;
  intro: string;
  emptyTitle: string;
  emptyDescription: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  category: ServiceCategory;
  iconName: ServiceIconName;
  summary: string;
  details: string;
  featuredNote?: string;
}

export type CampStatus = 'completed' | 'upcoming' | 'tba';

export interface CampRecord {
  id: string;
  title: string;
  venue: string;
  location: string;
  dateDisplay: string;
  isoDate: string | null;
  timeWindow: string;
  beneficiariesCount: number | null;
  beneficiariesDisplay: string;
  status: CampStatus;
  servicesProvided: string[];
  clinicalNotes: string;
  published: boolean;
  photos: ImageAsset[];
}

export type OutreachCategory = 'school' | 'college' | 'association';

export interface OutreachPartner {
  id: string;
  name: string;
  location: string;
  category: OutreachCategory;
  focus: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  attribution: string;
  context: string;
  campRefId?: string;
  isSample: boolean;
  consentNote: string;
}

export type GalleryCategory = 'camps' | 'relief' | 'awareness' | 'seasonal';

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  category: GalleryCategory;
  dateLabel: string;
  image: ImageAsset;
}

export interface InvolvementWay {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  whatsappPrefill: string;
}

export interface GetInvolvedContent {
  heading: string;
  intro: string;
  onlineGivingNote: string;
  ways: InvolvementWay[];
}

export interface SwanUpiContent {
  heading: string;
  description: string;
  qrImage: ImageAsset;
  upiId: string;
  payeeName: string;
  upiPaymentLink: string;
  buttonLabel: string;
}

export interface ContactContent {
  heading: string;
  intro: string;
  friendlyLine: string;
  officeHours: string;
  mapsLabel: string;
  enquiryPrompt: string;
  volunteerPrompt: string;
  formHeading: string;
  formSubmitLabel: string;
  confirmationTitle: string;
  confirmationBody: string;
  popupFallbackLabel: string;
}

export interface FooterQuickLink {
  id: string;
  label: string;
  targetSectionId: SectionId;
}

export interface FooterContent {
  summary: string;
  registrationLine: string;
  copyrightLine: string;
  copyrightHolder: string;
  quickLinks: FooterQuickLink[];
}

export interface SeoSettings {
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: ImageAsset;
}

export interface SiteContent {
  version: number;
  updatedAt: string;
  settings: SiteSettings;
  theme: ThemeSettings;
  navigation: NavItem[];
  sectionOrder: SectionId[];
  sections: SectionConfig[];
  hero: HeroContent;
  moments: MomentsSectionContent;
  statsSection: ImpactSectionContent;
  stats: ImpactStat[];
  about: AboutContent;
  foundersSection: FoundersSectionContent;
  founders: FounderProfile[];
  servicesSection: ServicesSectionContent;
  services: ServiceItem[];
  campsSection: CampsSectionContent;
  camps: CampRecord[];
  outreachSection: OutreachSectionContent;
  outreach: OutreachPartner[];
  testimonialsSection: TestimonialsSectionContent;
  testimonials: TestimonialItem[];
  gallerySection: GallerySectionContent;
  gallery: GalleryItem[];
  getInvolved: GetInvolvedContent;
  swanUpi: SwanUpiContent;
  contact: ContactContent;
  footer: FooterContent;
  seo: SeoSettings;
}
