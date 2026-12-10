import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { Button, Container, IconButton, SmartImage } from '@/components/ui';
import type { NavItem, SectionConfig, SectionId, SiteSettings } from '@/content/schema';
import { cn } from '@/lib/cn';
import { MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import { scrollToSection } from '@/lib/scroll';
import { useScrollSpy } from '@/lib/useScrollSpy';
import { MobileNavDrawer } from './MobileNavDrawer';
import styles from './Navbar.module.css';

export interface NavbarProps {
  settings: SiteSettings;
  navigation: NavItem[];
  sections: SectionConfig[];
  previewMode?: boolean;
  stackedOffsetY?: number | null;
}

const SCROLL_THRESHOLD_PX = 24;

export function Navbar({
  settings,
  navigation,
  sections,
  previewMode = false,
  stackedOffsetY = null,
}: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { prefersReducedMotion, transition } = useEditorialMotion();

  const visibleNavItems = useMemo(() => {
    const visibleSectionSet = new Set(sections.filter((sec) => sec.visible).map((sec) => sec.id));
    return [...navigation]
      .filter((item) => item.visible && visibleSectionSet.has(item.targetSectionId))
      .sort((a, b) => a.order - b.order);
  }, [navigation, sections]);

  const targetIds = useMemo(
    () => visibleNavItems.map((item) => item.targetSectionId),
    [visibleNavItems],
  );
  const [activeId, setActiveId] = useScrollSpy(targetIds);

  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > SCROLL_THRESHOLD_PX);
      if (y <= SCROLL_THRESHOLD_PX) {
        setActiveId(null);
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [setActiveId]);

  const handleNavigate = (sectionId: SectionId) => {
    setActiveId(sectionId);
    scrollToSection(sectionId, prefersReducedMotion);
  };

  const HeaderTag = previewMode ? 'div' : 'header';

  return (
    <>
      <HeaderTag
        data-site-navbar="true"
        style={
          !previewMode && stackedOffsetY !== null
            ? { position: 'absolute', top: `${String(stackedOffsetY)}px` }
            : undefined
        }
        className={cn(
          styles.header,
          scrolled && styles.scrolled,
          previewMode && styles.previewHeader,
        )}
      >
        <Container>
          <div className={styles.inner}>
            <a
              href="#/"
              className={styles.brand}
              onClick={(event) => {
                event.preventDefault();
                setActiveId(null);
                window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
              }}
            >
              <div className={styles.logoBox}>
                <SmartImage
                  src={settings.logoImage.src}
                  alt={settings.logoImage.alt}
                  size="thumb"
                  aspectRatio="1 / 1"
                  objectFit="contain"
                  loading="eager"
                  className={styles.logoFrame}
                />
              </div>
              <div className={styles.brandText}>
                <span className={styles.brandName}>{settings.shortName}</span>
                <span className={styles.brandMeta}>
                  Reg. {settings.registrationNumber} | {settings.address.city}
                </span>
              </div>
            </a>

            <nav aria-label="Primary navigation" className={styles.desktopNav}>
              <ul className={styles.navList}>
                {visibleNavItems.map((item) => {
                  const isActive = activeId === item.targetSectionId;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={cn(styles.navLink, isActive && styles.navLinkActive)}
                        aria-current={isActive ? 'location' : undefined}
                        onClick={() => handleNavigate(item.targetSectionId)}
                      >
                        <span>{item.label}</span>
                        {isActive ? (
                          <motion.span
                            layoutId={prefersReducedMotion ? undefined : 'navbar-active-underline'}
                            className={styles.underline}
                            transition={transition(MOTION_DURATION.fast)}
                          />
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <Button
                size="md"
                variant="primary"
                onClick={() => handleNavigate(settings.navCtaTarget)}
              >
                {settings.navCtaLabel}
              </Button>
            </nav>

            <div className={styles.mobileActions}>
              <IconButton
                icon={Menu}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                variant="secondary"
                size="md"
                onClick={() => setDrawerOpen(true)}
              />
            </div>
          </div>
        </Container>
      </HeaderTag>

      <MobileNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={settings.shortName}
        items={visibleNavItems}
        activeId={activeId}
        ctaLabel={settings.navCtaLabel}
        ctaTarget={settings.navCtaTarget}
        onNavigate={handleNavigate}
      />
    </>
  );
}
