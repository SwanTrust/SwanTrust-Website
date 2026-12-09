import { Container, CountUp, Heading, Reveal, Section, Text } from '@/components/ui';
import type { ImpactSectionContent, ImpactStat } from '@/content/schema';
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
  return (
    <Section
      id="stats"
      surface="surface"
      rhythm="compact"
      borderBottom
      ariaLabelledBy="stats-heading"
    >
      <Container>
        <div className={styles.headerRow}>
          <Heading as="h2" size="lg" tone="muted" id="stats-heading">
            {sectionContent.heading}
          </Heading>
        </div>

        <Reveal>
          <div className={styles.ledger}>
            {stats.map((stat) => {
              const parsed = parseStatValue(stat);
              return (
                <div key={stat.id} className={styles.metricCell}>
                  <div className={styles.figure}>
                    {parsed.num !== null ? (
                      <CountUp value={parsed.num} suffix={parsed.suffix} />
                    ) : (
                      stat.value
                    )}
                  </div>
                  <Text as="div" size="base" weight="semibold" tone="default" measure={false}>
                    {stat.label}
                  </Text>
                  <Text size="sm" tone="muted" measure={false}>
                    {stat.detail}
                  </Text>
                </div>
              );
            })}

            <div className={styles.statementCell}>
              <span className={styles.statementAccent} aria-hidden="true" />
              <Heading as="h3" size="lg" tone="navy">
                {sectionContent.statementTitle}
              </Heading>
              <Text size="sm" tone="muted" measure={false}>
                {sectionContent.statementBody}
              </Text>
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
