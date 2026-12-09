import { motion } from 'framer-motion';
import { ArrowDown, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button, Container, Heading, Icon, SmartImage, Tag, Text } from '@/components/ui';
import type { HeroContent, SectionId, SiteSettings } from '@/content/schema';
import { useEditorialMotion } from '@/lib/motion';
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
  const { prefersReducedMotion, revealVariants, staggerVariants } = useEditorialMotion();
  const containerVariants = staggerVariants(0.09);
  const itemVariants = revealVariants('up', 0);

  return (
    <section id="hero" aria-label={settings.trustName} className={styles.hero}>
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

            <motion.div variants={itemVariants}>
              <Heading as="h1" size="display" tone="navy">
                {hero.headline}
              </Heading>
            </motion.div>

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

          <motion.div variants={itemVariants} className={styles.brandColumn}>
            <div className={styles.emblemPlate}>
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
              <div className={styles.emblemFooter}>
                <Text size="sm" weight="semibold" tone="navy" measure={false}>
                  {settings.shortName}
                </Text>
                <Text size="xs" tone="muted" measure={false}>
                  {settings.address.line1}, {settings.address.city}, {settings.address.state}
                </Text>
                <Text size="xs" tone="muted" measure={false}>
                  Trust Phone: {formatPhoneDisplay(settings.phone)}
                </Text>
              </div>
            </div>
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
