import { useEffect, type ReactNode } from 'react';
import { MotionConfig } from 'framer-motion';
import { ToastProvider } from '@/components/ui/Toast';
import type { BodyFontChoice, HeadingFontChoice } from '@/content/schema';
import { resolveImageSrc } from '@/lib/images';
import { resolveDerivedThemeTokens } from '@/lib/themePresets';
import { useResolvedSiteContent } from '@/store/previewContext';

interface AppProvidersProps {
  children: ReactNode;
}

const HEADING_FONT_STACK: Record<HeadingFontChoice, string> = {
  fraunces: "'Fraunces Variable', Georgia, 'Times New Roman', serif",
  lora: "'Lora Variable', Georgia, 'Times New Roman', serif",
  serif: "Georgia, 'Times New Roman', serif",
};

const BODY_FONT_STACK: Record<BodyFontChoice, string> = {
  'public-sans':
    "'Public Sans Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  inter: "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  'system-sans': "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
};

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function AppProviders({ children }: AppProvidersProps) {
  const { theme, seo, settings } = useResolvedSiteContent();
  const logoSrc = settings.logoImage.src;

  useEffect(() => {
    if (theme.headingFont === 'lora') {
      void import('@fontsource-variable/lora');
    }
    if (theme.bodyFont === 'public-sans') {
      void import('@fontsource-variable/public-sans');
    }

    const root = document.documentElement;
    const derived = resolveDerivedThemeTokens(theme);
    root.style.setProperty('--color-ink', theme.ink);
    root.style.setProperty('--color-navy', theme.navy);
    root.style.setProperty('--color-midnight', derived.midnight);
    root.style.setProperty('--color-leaf', theme.leaf);
    root.style.setProperty('--color-gold', theme.leaf);
    root.style.setProperty('--color-dark-gold', derived.darkGold);
    root.style.setProperty('--color-sky', theme.sky);
    root.style.setProperty('--color-cta-bg', theme.sky);
    root.style.setProperty('--color-cta-text', derived.ctaText);
    root.style.setProperty('--color-cta-hover-bg', derived.ctaHoverBg);
    root.style.setProperty('--color-cta-hover-text', derived.ctaHoverText);
    root.style.setProperty('--color-mist', theme.mist);
    root.style.setProperty('--color-paper', theme.paper);
    root.style.setProperty('--color-line', theme.line);
    root.style.setProperty('--font-display', HEADING_FONT_STACK[theme.headingFont]);
    root.style.setProperty('--font-body', BODY_FONT_STACK[theme.bodyFont]);
  }, [theme]);

  useEffect(() => {
    document.title = seo.title;
    upsertMetaTag('name', 'description', seo.description);
    upsertMetaTag('property', 'og:type', 'website');
    upsertMetaTag('property', 'og:title', seo.ogTitle);
    upsertMetaTag('property', 'og:description', seo.ogDescription);
    const ogImg = resolveImageSrc(seo.ogImage.src);
    if (ogImg) {
      upsertMetaTag('property', 'og:image', ogImg);
    }
  }, [seo.description, seo.ogDescription, seo.ogImage.src, seo.ogTitle, seo.title]);

  useEffect(() => {
    const existingDynamic = document.querySelector<HTMLLinkElement>('link[data-dynamic-logo]');
    if (!logoSrc || logoSrc.trim() === '/images/Trust Logo.jpeg') {
      existingDynamic?.remove();
      return;
    }
    const resolved = resolveImageSrc(logoSrc);
    if (!resolved) {
      return;
    }
    let iconLink = existingDynamic;
    if (!iconLink) {
      iconLink = document.createElement('link');
      iconLink.rel = 'icon';
      iconLink.setAttribute('data-dynamic-logo', 'true');
      document.head.appendChild(iconLink);
    }
    iconLink.href = resolved;
  }, [logoSrc]);

  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>{children}</ToastProvider>
    </MotionConfig>
  );
}
