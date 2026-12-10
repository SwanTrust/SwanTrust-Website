import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button, Container, Heading, Icon, SmartImage, Tag, Text } from '@/components/ui';
import type { HeroContent, SectionId, SiteSettings } from '@/content/schema';
import {
  EDITORIAL_EASE,
  MOTION_DISTANCE,
  MOTION_DURATION,
  MOTION_STAGGER,
  useEditorialMotion,
} from '@/lib/motion';
import { scrollToSection } from '@/lib/scroll';
import { formatPhoneDisplay } from '@/lib/whatsapp';
import { SwanWingMotif } from './SwanWingMotif';
import styles from './Hero.module.css';

export interface HeroProps {
  hero: HeroContent;
  settings: SiteSettings;
  nextSectionId: SectionId;
}

export function Hero({ hero, settings, nextSectionId }: HeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const { prefersReducedMotion, revealVariants, staggerVariants } = useEditorialMotion();
  const containerVariants = staggerVariants(MOTION_STAGGER.heroWords);
  const itemVariants = revealVariants('up', 0);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const parallaxY = useTransform(
    scrollYProgress,
    [0, 1],
    [0, prefersReducedMotion ? 0 : MOTION_DISTANCE.heroParallax],
  );

  const headlineWords = hero.headline.trim().split(/\s+/).filter(Boolean);
  const underlineDelay = headlineWords.length * MOTION_STAGGER.heroWords + 0.14;

  return (
    <section ref={heroRef} id="hero" aria-label={settings.trustName} className={styles.hero}>
      <SwanWingMotif className={styles.motif} />

      <Container>
        <motion.div
          className={styles.grid}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <div className={styles.copyColumn}>
            <motion.div variants={itemVariants} className={styles.metaRow}>
              <Tag tone="navy" size="md" icon={ShieldCheck}>
                {hero.highlightNote}
              </Tag>
              <span className={styles.locationText}>
                {settings.address.line1}, {settings.address.city} - {settings.address.postalCode}
              </span>
            </motion.div>

            <div className={styles.headlineBlock}>
              <Heading as="h1" size="display" tone="navy" className={styles.headline}>
                <span className="sr-only">{hero.headline}</span>
                <span aria-hidden="true" className={styles.wordWrap}>
                  {headlineWords.map((word, idx) => (
                    <span key={`${word}-${String(idx)}`} className={styles.wordMask}>
                      <motion.span
                        className={styles.wordInner}
                        initial={
                          prefersReducedMotion ? { y: '0%', opacity: 0 } : { y: '105%', opacity: 0 }
                        }
                        animate={{ y: '0%', opacity: 1 }}
                        transition={{
                          duration: prefersReducedMotion
                            ? MOTION_DURATION.reducedFade
                            : MOTION_DURATION.word,
                          delay: prefersReducedMotion ? 0 : idx * MOTION_STAGGER.heroWords,
                          ease: EDITORIAL_EASE,
                        }}
                      >
                        {word}
                      </motion.span>
                    </span>
                  ))}
                </span>
              </Heading>

              <motion.div
                aria-hidden="true"
                className={styles.headlineUnderlineWrap}
                initial={
                  prefersReducedMotion
                    ? { clipPath: 'inset(0 0% 0 0)', opacity: 0 }
                    : { clipPath: 'inset(0 100% 0 0)', opacity: 0.9 }
                }
                animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
                transition={{
                  duration: prefersReducedMotion
                    ? MOTION_DURATION.reducedFade
                    : MOTION_DURATION.long,
                  delay: prefersReducedMotion ? 0 : underlineDelay,
                  ease: EDITORIAL_EASE,
                }}
              >
                <svg
                  viewBox="0 0 280 14"
                  fill="none"
                  preserveAspectRatio="none"
                  className={styles.headlineUnderlineSvg}
                >
                  <path
                    d="M3 10.5C72 3.2 184 2.4 277 8.5"
                    stroke="var(--color-dark-gold)"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>
              </motion.div>
            </div>

            <motion.p variants={itemVariants} className={styles.tagline}>
              {settings.tagline}
            </motion.p>

            <motion.div variants={itemVariants}>
              <Text size="lg" tone="muted">
                {hero.subheadline}
              </Text>
            </motion.div>

            <motion.div variants={itemVariants} className={styles.actions}>
              <Button
                variant="primary"
                size="lg"
                rightIcon={ArrowRight}
                onClick={() => scrollToSection(hero.primaryCtaTarget, prefersReducedMotion)}
              >
                {hero.primaryCtaLabel}
              </Button>
              <Button
                variant="secondary"
                size="lg"
                onClick={() => scrollToSection(hero.secondaryCtaTarget, prefersReducedMotion)}
              >
                {hero.secondaryCtaLabel}
              </Button>
            </motion.div>
          </div>

          <motion.div
            variants={itemVariants}
            style={{ y: parallaxY }}
            className={styles.brandColumn}
          >
            <aside aria-label="Trust identity seal" className={styles.crestMonument}>
              <div className={styles.crestTopBar} aria-hidden="true">
                <span className={styles.crestRuleNavy} />
                <span className={styles.crestRuleSky} />
                <span className={styles.crestRuleLeaf} />
              </div>

              <div className={styles.emblemMedia}>
                <SmartImage
                  src={settings.logoImage.src}
                  alt={settings.logoImage.alt}
                  aspectRatio="1 / 1"
                  objectFit="contain"
                  loading="eager"
                  className={styles.emblemFrame}
                />
              </div>

              <dl className={styles.crestLedger}>
                <div className={styles.crestRow}>
                  <dt className={styles.crestLabel}>Trust</dt>
                  <dd className={styles.crestValue}>{settings.shortName}</dd>
                </div>
                <div className={styles.crestRow}>
                  <dt className={styles.crestLabel}>Reg. No.</dt>
                  <dd className={styles.crestValue}>{settings.registrationNumber}</dd>
                </div>
                <div className={styles.crestRow}>
                  <dt className={styles.crestLabel}>Location</dt>
                  <dd className={styles.crestValue}>
                    {settings.address.line1}, {settings.address.city}
                  </dd>
                </div>
                <div className={styles.crestRow}>
                  <dt className={styles.crestLabel}>Phone</dt>
                  <dd className={styles.crestValue}>{formatPhoneDisplay(settings.phone)}</dd>
                </div>
              </dl>
            </aside>
          </motion.div>
        </motion.div>

        <div className={styles.scrollCueRow}>
          <button
            type="button"
            className={styles.scrollCueBtn}
            onClick={() => scrollToSection(nextSectionId, prefersReducedMotion)}
          >
            <Icon icon={ArrowDown} size="xs" />
            <span>{hero.scrollCueLabel}</span>
          </button>
        </div>
      </Container>
    </section>
  );
}
