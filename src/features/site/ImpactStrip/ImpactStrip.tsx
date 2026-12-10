import { motion } from 'framer-motion';
import { Container, CountUp, Heading, Reveal, Section, Text } from '@/components/ui';
import type { ImpactSectionContent, ImpactStat } from '@/content/schema';
import { EDITORIAL_EASE, MOTION_DURATION, REVEAL_VIEWPORT, useEditorialMotion } from '@/lib/motion';
import styles from './ImpactStrip.module.css';

export interface ImpactStripProps {
  sectionContent: ImpactSectionContent;
  stats: ImpactStat[];
}

function parseStatValue(stat: ImpactStat): { num: number | null; suffix: string } {
  if (typeof stat.numericValue === 'number' && Number.isFinite(stat.numericValue)) {
    return { num: stat.numericValue, suffix: stat.suffix ?? '' };
  }
  const match = stat.value.trim().match(/^(\d+)(.*)$/);
  if (match && match[1]) {
    return { num: Number(match[1]), suffix: stat.suffix ?? match[2] ?? '' };
  }
  return { num: null, suffix: '' };
}

export function ImpactStrip({ sectionContent, stats }: ImpactStripProps) {
  const { prefersReducedMotion } = useEditorialMotion();

  return (
    <Section
      id="stats"
      surface="midnight"
      rhythm="compact"
      borderBottom
      ariaLabelledBy="stats-heading"
    >
      <Container>
        <div className={styles.headerRow}>
          <Heading as="h2" size="lg" tone="inverse" id="stats-heading">
            {sectionContent.heading}
          </Heading>
        </div>

        <Reveal>
          <div className={styles.ledger}>
            <div className={styles.metricsBand}>
              {stats.map((stat, idx) => {
                const parsed = parseStatValue(stat);
                const progressScale = Math.min(1, 0.62 + idx * 0.14);
                return (
                  <div key={stat.id} className={styles.metricCell}>
                    <div className={styles.figure}>
                      {parsed.num !== null ? (
                        <CountUp value={parsed.num} suffix={parsed.suffix} />
                      ) : (
                        stat.value
                      )}
                    </div>
                    <Text as="div" size="base" weight="semibold" tone="inverse" measure={false}>
                      {stat.label}
                    </Text>
                    <Text size="sm" tone="inverse" measure={false} className={styles.darkDetail}>
                      {stat.detail}
                    </Text>
                    <div className={styles.progressTrack} aria-hidden="true">
                      <motion.div
                        className={styles.progressFill}
                        initial={
                          prefersReducedMotion
                            ? { scaleX: progressScale, opacity: 0 }
                            : { scaleX: 0 }
                        }
                        whileInView={{ scaleX: progressScale, opacity: 1 }}
                        viewport={REVEAL_VIEWPORT}
                        transition={{
                          duration: prefersReducedMotion
                            ? MOTION_DURATION.reducedFade
                            : MOTION_DURATION.long,
                          delay: prefersReducedMotion ? 0 : idx * 0.08,
                          ease: EDITORIAL_EASE,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <aside aria-label={sectionContent.statementTitle} className={styles.statementPanel}>
              <span className={styles.statementAccent} aria-hidden="true" />
              <Heading as="h3" size="lg" tone="inverse">
                {sectionContent.statementTitle}
              </Heading>
              <Text size="sm" tone="inverse" measure={false} className={styles.darkDetail}>
                {sectionContent.statementBody}
              </Text>
            </aside>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
