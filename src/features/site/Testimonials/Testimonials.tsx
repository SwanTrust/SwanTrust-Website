import { useMemo } from 'react';
import { Carousel, Container, Heading, Reveal, Section, Text } from '@/components/ui';
import type { TestimonialItem, TestimonialsSectionContent } from '@/content/schema';
import styles from './Testimonials.module.css';

export interface TestimonialsProps {
  sectionContent: TestimonialsSectionContent;
  testimonials: TestimonialItem[];
}

const CAROUSEL_INTERVAL_MS = 7000;

export function Testimonials({ sectionContent, testimonials }: TestimonialsProps) {
  const slides = useMemo(
    () =>
      testimonials.map((item) => ({
        id: item.id,
        label: item.context,
        content: (
          <figure className={styles.quotePanel}>
            <blockquote className={styles.quote}>
              <span className={styles.quoteMark} aria-hidden="true">
                {'\u201C'}
              </span>
              {item.quote}
              <span className={styles.quoteMark} aria-hidden="true">
                {'\u201D'}
              </span>
            </blockquote>
            <figcaption className={styles.attribution}>
              <Text as="span" size="base" weight="semibold" tone="default" measure={false}>
                {item.attribution}
              </Text>
              {item.context ? <span className={styles.attrRule} aria-hidden="true" /> : null}
              <span className={styles.context}>{item.context}</span>
            </figcaption>
          </figure>
        ),
      })),
    [testimonials],
  );

  return (
    <Section
      id="testimonials"
      surface="paper"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="testimonials-heading"
    >
      <Container width="narrow">
        <Reveal className={styles.wrapper}>
          <div className={styles.header}>
            <Heading as="h2" id="testimonials-heading">
              {sectionContent.heading}
            </Heading>
            <Text size="base" tone="muted">
              {sectionContent.intro}
            </Text>
          </div>

          {slides.length === 0 ? (
            <Text size="sm" tone="muted">
              Community reflections from upcoming camps will be shared here.
            </Text>
          ) : (
            <Carousel
              slides={slides}
              ariaLabel={`${sectionContent.heading} slides`}
              autoPlayIntervalMs={CAROUSEL_INTERVAL_MS}
            />
          )}
        </Reveal>
      </Container>
    </Section>
  );
}
