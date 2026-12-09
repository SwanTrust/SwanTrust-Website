import { Container, Divider, Heading, Reveal, Section, Text } from '@/components/ui';
import type { AboutContent } from '@/content/schema';
import styles from './About.module.css';

export interface AboutProps {
  about: AboutContent;
}

export function About({ about }: AboutProps) {
  return (
    <Section
      id="about"
      surface="paper"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="about-heading"
    >
      <Container>
        <div className={styles.layout}>
          <Reveal className={styles.introColumn}>
            <Heading as="h2" id="about-heading">
              {about.heading}
            </Heading>
            <Text size="lg">{about.summary}</Text>
            <Text tone="muted">{about.belief}</Text>

            <ul className={styles.pillarsList}>
              {about.pillars.map((pillar) => (
                <li key={pillar.id} className={styles.pillarItem}>
                  <Heading as="h3" size="lg" tone="navy">
                    {pillar.title}
                  </Heading>
                  <Text size="sm" tone="muted">
                    {pillar.description}
                  </Text>
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={0.1}>
            <aside aria-label="Mission and Vision" className={styles.statementColumn}>
              <div className={styles.statementBlock}>
                <Heading as="h3" size="xl" tone="navy">
                  {about.missionHeading}
                </Heading>
                <Text>{about.missionStatement}</Text>
              </div>

              <Divider />

              <div className={styles.statementBlock}>
                <Heading as="h3" size="xl" tone="navy">
                  {about.visionHeading}
                </Heading>
                <blockquote className={styles.visionQuote}>
                  <span className={styles.quoteMark} aria-hidden="true">
                    {'\u201C'}
                  </span>
                  {about.visionQuote}
                  <span className={styles.quoteMark} aria-hidden="true">
                    {'\u201D'}
                  </span>
                </blockquote>
              </div>
            </aside>
          </Reveal>
        </div>
      </Container>
    </Section>
  );
}
