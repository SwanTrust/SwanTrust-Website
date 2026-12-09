import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Container, Heading, SmartImage, Text } from '@/components/ui';
import type { FooterContent, NavItem, SectionConfig, SiteSettings } from '@/content/schema';
import { useEditorialMotion } from '@/lib/motion';
import { scrollToSection } from '@/lib/scroll';
import {
  buildTelUrl,
  buildWhatsAppUrl,
  formatPhoneDisplay,
  hasValidWhatsAppRecipient,
} from '@/lib/whatsapp';
import styles from './Footer.module.css';

export interface FooterProps {
  footer: FooterContent;
  settings: SiteSettings;
  navigation: NavItem[];
  sections: SectionConfig[];
  previewMode?: boolean;
}

export function Footer({
  footer,
  settings,
  navigation,
  sections,
  previewMode = false,
}: FooterProps) {
  const { prefersReducedMotion } = useEditorialMotion();
  const FooterTag = previewMode ? 'div' : 'footer';

  const quickLinks = useMemo(() => {
    const visibleSectionSet = new Set(sections.filter((sec) => sec.visible).map((sec) => sec.id));
    return [...navigation]
      .filter((item) => item.visible && visibleSectionSet.has(item.targetSectionId))
      .sort((a, b) => a.order - b.order);
  }, [navigation, sections]);

  const fullAddress = `${settings.address.line1}, ${settings.address.city} - ${settings.address.postalCode}, ${settings.address.state}, ${settings.address.country}`;

  return (
    <FooterTag className={styles.footer}>
      <Container>
        <div className={styles.topGrid}>
          <div className={styles.brandCol}>
            <div className={styles.brandHeader}>
              <div className={styles.logoBox}>
                <SmartImage
                  src={settings.logoImage.src}
                  alt={settings.logoImage.alt}
                  aspectRatio="1 / 1"
                  objectFit="contain"
                  className={styles.logoFrame}
                />
              </div>
              <div className={styles.brandTitle}>
                <Heading as="h2" size="lg" tone="navy">
                  {settings.trustName}
                </Heading>
                <Text size="xs" tone="muted" measure={false}>
                  {footer.registrationLine}
                </Text>
              </div>
            </div>
            <Text size="sm" tone="muted">
              {footer.summary}
            </Text>
          </div>

          <nav aria-label="Footer quick links" className={styles.col}>
            <Heading as="h3" size="lg" tone="default">
              Navigation
            </Heading>
            <ul className={styles.linkList}>
              {quickLinks.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.navButton}
                    onClick={() => scrollToSection(item.targetSectionId, prefersReducedMotion)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.col}>
            <Heading as="h3" size="lg" tone="default">
              Contact
            </Heading>
            <div className={styles.contactList}>
              <span>{fullAddress}</span>
              <a href={buildTelUrl(settings.phone)} className={styles.contactLink}>
                Phone: {formatPhoneDisplay(settings.phone)}
              </a>
              {hasValidWhatsAppRecipient(settings.whatsappNumber) ? (
                <a
                  href={buildWhatsAppUrl(settings.whatsappNumber, settings.whatsappDefaultMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.contactLink}
                >
                  WhatsApp: {formatPhoneDisplay(settings.whatsappNumber)}
                </a>
              ) : null}
              {settings.email.trim().length > 0 ? (
                <a href={`mailto:${settings.email.trim()}`} className={styles.contactLink}>
                  Email: {settings.email.trim()}
                </a>
              ) : null}
              {settings.socialLinks
                .filter((item) => item.url.trim().length > 0)
                .map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.contactLink}
                  >
                    {item.label}
                  </a>
                ))}
            </div>
          </div>
        </div>

        <div className={styles.bottomBar}>
          <Text size="xs" tone="muted" measure={false}>
            {footer.copyrightLine}
          </Text>
          <Link to="/admin" className={styles.adminLink}>
            Admin console
          </Link>
        </div>
      </Container>
    </FooterTag>
  );
}
