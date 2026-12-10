import { useMemo, useState } from 'react';
import {
  Container,
  Heading,
  Lightbox,
  Reveal,
  RevealGroup,
  RevealItem,
  Section,
  SmartImage,
  Tag,
  Text,
  type LightboxItem,
} from '@/components/ui';
import type { GalleryItem, GallerySectionContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import { MOTION_STAGGER } from '@/lib/motion';
import styles from './Gallery.module.css';

export interface GalleryProps {
  sectionContent: GallerySectionContent;
  items: GalleryItem[];
}

function isWideSlot(index: number): boolean {
  const mod = index % 4;
  return mod === 0 || mod === 3;
}

export function Gallery({ sectionContent, items }: GalleryProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxItems = useMemo<LightboxItem[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        src: item.image.src,
        alt: item.image.alt,
        title: item.title,
        caption: item.caption,
      })),
    [items],
  );

  return (
    <Section
      id="gallery"
      surface="mist"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="gallery-heading"
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="gallery-heading">
            {sectionContent.heading}
          </Heading>
          <Text size="lg" tone="muted">
            {sectionContent.intro}
          </Text>
        </Reveal>

        {items.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyCopy}>
              <Heading as="h3" size="lg" tone="navy">
                {sectionContent.emptyTitle}
              </Heading>
              <Text size="sm" tone="muted">
                {sectionContent.emptyDescription}
              </Text>
            </div>
            <div className={styles.emptyGrid}>
              <SmartImage
                src=""
                alt={sectionContent.emptyTitle}
                aspectRatio="4 / 3"
                placeholderTitle="Medical camp photography placeholder"
              />
              <SmartImage
                src=""
                alt={sectionContent.emptyTitle}
                aspectRatio="4 / 3"
                placeholderTitle="Community relief photography placeholder"
              />
            </div>
          </div>
        ) : (
          <RevealGroup staggerSeconds={MOTION_STAGGER.gallery} className={styles.grid}>
            {items.map((item, index) => {
              const wide = isWideSlot(index);
              return (
                <RevealItem
                  key={item.id}
                  className={cn(wide ? styles.tileWide : styles.tileStandard)}
                >
                  <button
                    type="button"
                    className={styles.tileBtn}
                    aria-label={`View ${item.title} in gallery viewer`}
                    onClick={() => setLightboxIndex(index)}
                  >
                    <SmartImage
                      src={item.image.src}
                      alt={item.image.alt}
                      size="thumb"
                      aspectRatio={wide ? '16 / 10' : '4 / 3'}
                      loading="lazy"
                      hoverZoom
                      placeholderTitle={item.title}
                      className={styles.imageWrap}
                    />
                    <div className={styles.tileMeta}>
                      <div className={styles.tileTop}>
                        <Heading as="h3" size="lg" tone="navy">
                          {item.title}
                        </Heading>
                        <Tag tone="neutral" size="sm">
                          {item.dateLabel}
                        </Tag>
                      </div>
                      <Text size="sm" tone="muted" measure={false}>
                        {item.caption}
                      </Text>
                    </div>
                  </button>
                </RevealItem>
              );
            })}
          </RevealGroup>
        )}
      </Container>

      <Lightbox
        open={lightboxIndex !== null}
        onClose={() => setLightboxIndex(null)}
        items={lightboxItems}
        activeIndex={lightboxIndex ?? 0}
        onIndexChange={setLightboxIndex}
      />
    </Section>
  );
}
