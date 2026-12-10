import { useMemo, useState, type CSSProperties } from 'react';
import { Pause, Play } from 'lucide-react';
import {
  Button,
  Container,
  Heading,
  Lightbox,
  Reveal,
  Section,
  SmartImage,
  Text,
  type LightboxItem,
} from '@/components/ui';
import type { MomentsSectionContent, MomentsSpeed } from '@/content/schema';
import { cn } from '@/lib/cn';
import styles from './Moments.module.css';

export interface MomentsProps {
  sectionContent: MomentsSectionContent;
}

const SPEED_DURATION_CSS: Record<MomentsSpeed, string> = {
  slow: 'calc(var(--moments-loop-duration) * 1.4)',
  normal: 'var(--moments-loop-duration)',
  fast: 'calc(var(--moments-loop-duration) * 0.65)',
};

function derivePngFallback(src: string): string {
  const trimmed = src.trim();
  if (/^\/images\/gallery\/scroll-\d+\.webp$/i.test(trimmed)) {
    return trimmed.replace(/\.webp$/i, '.png');
  }
  return '';
}

export function Moments({ sectionContent }: MomentsProps) {
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const items = sectionContent.items;
  const lightboxItems = useMemo<LightboxItem[]>(
    () =>
      items.map((item) => ({
        id: item.id,
        src: item.image.src,
        fallbackSrc: derivePngFallback(item.image.src),
        alt: item.image.alt,
        title: sectionContent.heading,
        caption: item.caption.trim() || item.image.alt,
      })),
    [items, sectionContent.heading],
  );

  const trackStyle: CSSProperties = {
    '--moments-duration': SPEED_DURATION_CSS[sectionContent.speed],
  } as CSSProperties;

  const isPaused = isUserPaused || lightboxIndex !== null;

  const renderTile = (item: (typeof items)[number], index: number, isDuplicate: boolean) => {
    const fallbackSrc = derivePngFallback(item.image.src);
    const hasCaption = item.caption.trim().length > 0;
    const captionMatchesAlt =
      hasCaption && item.caption.trim().toLowerCase() === item.image.alt.trim().toLowerCase();

    return (
      <button
        key={isDuplicate ? `${item.id}-dup` : item.id}
        type="button"
        tabIndex={isDuplicate ? -1 : undefined}
        aria-label={
          hasCaption
            ? `Open photo in viewer: ${item.caption}`
            : `Open photo in viewer: ${item.image.alt}`
        }
        className={styles.tileButton}
        onClick={() => setLightboxIndex(index)}
      >
        <SmartImage
          src={item.image.src}
          fallbackSrc={fallbackSrc}
          alt={item.image.alt}
          size="thumb"
          width={1600}
          height={900}
          aspectRatio="16 / 9"
          loading="lazy"
          hoverZoom
          placeholderTitle={item.caption || item.image.alt}
          className={styles.tileImageFrame}
        />
        {hasCaption ? (
          <span className={styles.captionScrim} aria-hidden={captionMatchesAlt || undefined}>
            <span className={styles.captionText}>{item.caption}</span>
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <Section
      id="moments"
      surface="paper"
      rhythm="compact"
      borderBottom
      ariaLabelledBy="moments-heading"
    >
      <Container>
        <Reveal className={styles.headerRow}>
          <div className={styles.headerCopy}>
            <Heading as="h2" id="moments-heading" tone="navy">
              {sectionContent.heading}
            </Heading>
            {sectionContent.subtitle.trim().length > 0 ? (
              <Text size="base" tone="muted">
                {sectionContent.subtitle}
              </Text>
            ) : null}
          </div>

          {items.length > 0 ? (
            <div className={styles.controlsRow}>
              <Button
                variant="quiet"
                size="sm"
                leftIcon={isUserPaused ? Play : Pause}
                aria-pressed={isUserPaused}
                aria-label={
                  isUserPaused ? 'Play scrolling photo strip' : 'Pause scrolling photo strip'
                }
                onClick={() => setIsUserPaused((prev) => !prev)}
              >
                {isUserPaused ? 'Play' : 'Pause'}
              </Button>
            </div>
          ) : null}
        </Reveal>
      </Container>

      {items.length === 0 ? (
        <Container>
          <Text size="sm" tone="muted">
            Strip photographs can be added from the Moments of Care admin editor.
          </Text>
        </Container>
      ) : (
        <div
          className={styles.viewport}
          role="region"
          aria-label={`${sectionContent.heading} photo strip`}
        >
          <div
            data-marquee-track="true"
            style={trackStyle}
            className={cn(
              styles.marqueeTrack,
              sectionContent.direction === 'right' ? styles.trackRight : styles.trackLeft,
              isPaused && styles.marqueePaused,
            )}
          >
            <div className={styles.trackGroup}>
              {items.map((item, idx) => renderTile(item, idx, false))}
            </div>
            <div className={styles.trackGroup} aria-hidden="true">
              {items.map((item, idx) => renderTile(item, idx, true))}
            </div>
          </div>
        </div>
      )}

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
