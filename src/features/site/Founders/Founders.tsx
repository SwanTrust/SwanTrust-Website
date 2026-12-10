import { useEffect, useRef, useState } from 'react';
import {
  Container,
  Divider,
  Heading,
  Reveal,
  RevealCurtain,
  Section,
  SmartImage,
  Text,
} from '@/components/ui';
import type { FounderProfile, FoundersSectionContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import { useEditorialMotion } from '@/lib/motion';
import styles from './Founders.module.css';

export interface FoundersProps {
  sectionContent: FoundersSectionContent;
  founders: FounderProfile[];
}

export function Founders({ sectionContent, founders }: FoundersProps) {
  const quoteSentinelRef = useRef<HTMLDivElement>(null);
  const [isMidnightActive, setIsMidnightActive] = useState(false);
  const { prefersReducedMotion } = useEditorialMotion();

  useEffect(() => {
    const target = quoteSentinelRef.current;
    if (!target || prefersReducedMotion || typeof IntersectionObserver !== 'function') {
      setIsMidnightActive(false);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsMidnightActive(entry.isIntersecting);
        }
      },
      { rootMargin: '-18% 0px -18% 0px', threshold: 0.15 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const darkActive = isMidnightActive && !prefersReducedMotion;

  return (
    <Section
      id="founders"
      surface={darkActive ? 'midnight' : 'paper'}
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="founders-heading"
      className={cn(styles.foundersSection, darkActive && styles.foundersSectionDark)}
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="founders-heading" tone={darkActive ? 'inverse' : 'navy'}>
            {sectionContent.heading}
          </Heading>
          <Text size="lg" tone={darkActive ? 'inverse' : 'muted'} className={styles.introText}>
            {sectionContent.intro}
          </Text>
        </Reveal>

        {founders.length === 0 ? (
          <Text size="sm" tone={darkActive ? 'inverse' : 'muted'}>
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
                        <RevealCurtain>
                          <SmartImage
                            src={founder.image.src}
                            alt={founder.image.alt}
                            size="thumb"
                            aspectRatio="4 / 5"
                            placeholderTitle={`${founder.name} portrait`}
                          />
                        </RevealCurtain>
                      </div>

                      <div className={styles.contentCol}>
                        <div className={styles.identity}>
                          <Heading as="h3" size="2xl" tone={darkActive ? 'inverse' : 'navy'}>
                            {founder.name}
                          </Heading>
                          <div className={styles.role}>{founder.role}</div>
                          <Text
                            size="sm"
                            tone={darkActive ? 'inverse' : 'muted'}
                            measure={false}
                            className={styles.metaText}
                          >
                            {founder.credentials}
                          </Text>
                        </div>

                        <Text tone={darkActive ? 'inverse' : 'default'}>{founder.bio}</Text>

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
                          <div
                            ref={index === 0 ? quoteSentinelRef : undefined}
                            data-surface="midnight"
                            className={styles.pullQuoteWrap}
                          >
                            <blockquote className={styles.pullQuote}>
                              <span className={styles.quoteAccent} aria-hidden="true">
                                {'\u201C'}
                              </span>
                              {founder.visionQuote}
                              <span className={styles.quoteAccent} aria-hidden="true">
                                {'\u201D'}
                              </span>
                            </blockquote>
                          </div>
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
