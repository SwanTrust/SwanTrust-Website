import { Container, Divider, Heading, Reveal, Section, SmartImage, Text } from '@/components/ui';
import type { FounderProfile, FoundersSectionContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import styles from './Founders.module.css';

export interface FoundersProps {
  sectionContent: FoundersSectionContent;
  founders: FounderProfile[];
}

export function Founders({ sectionContent, founders }: FoundersProps) {
  return (
    <Section
      id="founders"
      surface="surface"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="founders-heading"
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="founders-heading">
            {sectionContent.heading}
          </Heading>
          <Text size="lg" tone="muted">
            {sectionContent.intro}
          </Text>
        </Reveal>

        {founders.length === 0 ? (
          <Text size="sm" tone="muted">
            Leadership profiles will be added soon.
          </Text>
        ) : (
          <div className={styles.rows}>
            {founders.map((founder, index) => {
              const isReversed = index % 2 === 1;
              return (
                <div key={founder.id}>
                  {index > 0 ? <Divider spacing="lg" /> : null}
                  <Reveal>
                    <article className={cn(styles.row, isReversed && styles.rowReversed)}>
                      <div className={styles.mediaCol}>
                        <SmartImage
                          src={founder.image.src}
                          alt={founder.image.alt}
                          aspectRatio="4 / 5"
                          placeholderTitle={`${founder.name} portrait`}
                        />
                      </div>

                      <div className={styles.contentCol}>
                        <div className={styles.identity}>
                          <Heading as="h3" size="2xl" tone="navy">
                            {founder.name}
                          </Heading>
                          <div className={styles.role}>{founder.role}</div>
                          <Text size="sm" tone="muted" measure={false}>
                            {founder.credentials}
                          </Text>
                        </div>

                        <Text>{founder.bio}</Text>

                        {founder.highlights.length > 0 ? (
                          <ul className={styles.highlights}>
                            {founder.highlights.map((item) => (
                              <li key={item} className={styles.highlightItem}>
                                <span className={styles.highlightBullet} aria-hidden="true" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        {founder.visionQuote ? (
                          <blockquote className={styles.pullQuote}>
                            <span className={styles.quoteAccent} aria-hidden="true">
                              {'\u201C'}
                            </span>
                            {founder.visionQuote}
                            <span className={styles.quoteAccent} aria-hidden="true">
                              {'\u201D'}
                            </span>
                          </blockquote>
                        ) : null}
                      </div>
                    </article>
                  </Reveal>
                </div>
              );
            })}
          </div>
        )}
      </Container>
    </Section>
  );
}
