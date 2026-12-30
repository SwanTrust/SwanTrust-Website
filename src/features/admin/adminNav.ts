import {
  Archive,
  BarChart3,
  BookOpen,
  FileText,
  Handshake,
  History,
  Image as ImageIcon,
  Images,
  KeyRound,
  LayoutDashboard,
  ListOrdered,
  MessageSquareQuote,
  Palette,
  Phone,
  QrCode,
  Settings,
  ShieldCheck,
  Stethoscope,
  Tent,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { SiteContent } from '@/content/schema';

export interface AdminNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  isDirty?: (draft: SiteContent, published: SiteContent) => boolean;
}

export interface AdminNavGroup {
  groupLabel: string;
  items: AdminNavItem[];
}

function diff(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) !== JSON.stringify(b);
}

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    groupLabel: 'Site',
    items: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      {
        to: '/admin/settings',
        label: 'Site Settings',
        icon: Settings,
        isDirty: (d, p) =>
          diff(d.settings, p.settings) || d.footer.copyrightLine !== p.footer.copyrightLine,
      },
      {
        to: '/admin/theme',
        label: 'Theme & Fonts',
        icon: Palette,
        isDirty: (d, p) => diff(d.theme, p.theme),
      },
      {
        to: '/admin/navigation',
        label: 'Navigation & Layout',
        icon: ListOrdered,
        isDirty: (d, p) =>
          diff(d.navigation, p.navigation) ||
          diff(d.sectionOrder, p.sectionOrder) ||
          diff(d.sections, p.sections) ||
          d.settings.navCtaLabel !== p.settings.navCtaLabel ||
          d.settings.navCtaTarget !== p.settings.navCtaTarget,
      },
    ],
  },
  {
    groupLabel: 'Content',
    items: [
      {
        to: '/admin/hero',
        label: 'Hero',
        icon: ShieldCheck,
        isDirty: (d, p) => diff(d.hero, p.hero),
      },
      {
        to: '/admin/moments',
        label: 'Moments of Care',
        icon: Images,
        isDirty: (d, p) => diff(d.moments, p.moments),
      },
      {
        to: '/admin/stats',
        label: 'Impact Stats',
        icon: BarChart3,
        isDirty: (d, p) => diff(d.stats, p.stats) || diff(d.statsSection, p.statsSection),
      },
      {
        to: '/admin/about',
        label: 'About, Mission & Vision',
        icon: BookOpen,
        isDirty: (d, p) => diff(d.about, p.about),
      },
      {
        to: '/admin/founders',
        label: 'Founders',
        icon: Users,
        isDirty: (d, p) =>
          diff(d.founders, p.founders) || diff(d.foundersSection, p.foundersSection),
      },
      {
        to: '/admin/services',
        label: 'Services',
        icon: Stethoscope,
        isDirty: (d, p) =>
          diff(d.services, p.services) || diff(d.servicesSection, p.servicesSection),
      },
      {
        to: '/admin/camps',
        label: 'Medical Camps',
        icon: Tent,
        isDirty: (d, p) => diff(d.camps, p.camps) || diff(d.campsSection, p.campsSection),
      },
      {
        to: '/admin/outreach',
        label: 'Outreach',
        icon: FileText,
        isDirty: (d, p) =>
          diff(d.outreach, p.outreach) || diff(d.outreachSection, p.outreachSection),
      },
      {
        to: '/admin/testimonials',
        label: 'Testimonials',
        icon: MessageSquareQuote,
        isDirty: (d, p) =>
          diff(d.testimonials, p.testimonials) ||
          diff(d.testimonialsSection, p.testimonialsSection),
      },
      {
        to: '/admin/get-involved',
        label: 'Get Involved',
        icon: Handshake,
        isDirty: (d, p) => diff(d.getInvolved, p.getInvolved),
      },
      {
        to: '/admin/swan-upi',
        label: 'Swan UPI',
        icon: QrCode,
        isDirty: (d, p) => diff(d.swanUpi, p.swanUpi),
      },
      {
        to: '/admin/contact-seo',
        label: 'Contact, Footer & SEO',
        icon: Phone,
        isDirty: (d, p) =>
          diff(d.contact, p.contact) || diff(d.footer, p.footer) || diff(d.seo, p.seo),
      },
    ],
  },
  {
    groupLabel: 'Media',
    items: [
      {
        to: '/admin/gallery',
        label: 'Photo Gallery',
        icon: Images,
        isDirty: (d, p) => diff(d.gallery, p.gallery) || diff(d.gallerySection, p.gallerySection),
      },
      { to: '/admin/media', label: 'Media Library', icon: ImageIcon },
    ],
  },
  {
    groupLabel: 'Publishing & Data',
    items: [
      { to: '/admin/history', label: 'Version History', icon: History },
      { to: '/admin/publishing', label: 'Publishing Access', icon: KeyRound },
      { to: '/admin/data', label: 'Data Tools', icon: Archive },
    ],
  },
];

const ROUTE_TITLES: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/settings': 'Site Settings',
  '/admin/theme': 'Theme & Fonts',
  '/admin/navigation': 'Navigation & Layout',
  '/admin/hero': 'Hero',
  '/admin/moments': 'Moments of Care',
  '/admin/stats': 'Impact Stats',
  '/admin/about': 'About, Mission & Vision',
  '/admin/founders': 'Founders',
  '/admin/services': 'Services',
  '/admin/camps': 'Medical Camps',
  '/admin/outreach': 'Outreach',
  '/admin/testimonials': 'Testimonials',
  '/admin/get-involved': 'Get Involved',
  '/admin/swan-upi': 'Swan UPI',
  '/admin/contact-seo': 'Contact, Footer & SEO',
  '/admin/gallery': 'Photo Gallery',
  '/admin/media': 'Media Library',
  '/admin/history': 'Version History',
  '/admin/publishing': 'Publishing Access',
  '/admin/data': 'Data Tools',
};

export function getAdminBreadcrumb(pathname: string): string {
  return ROUTE_TITLES[pathname] ?? 'Overview';
}
