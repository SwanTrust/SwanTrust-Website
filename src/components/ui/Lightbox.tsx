import { useCallback, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { resolveImageSrc } from '@/lib/images';
import { Heading } from './Heading';
import { IconButton } from './IconButton';
import { Modal } from './Modal';
import { SmartImage } from './SmartImage';
import { Text } from './Text';
import styles from './Lightbox.module.css';

export interface LightboxItem {
  id: string;
  src: string;
  fallbackSrc?: string;
  alt: string;
  title?: string;
  caption?: string;
}

export interface LightboxProps {
  open: boolean;
  onClose: () => void;
  items: LightboxItem[];
  activeIndex: number;
  onIndexChange: (nextIndex: number) => void;
}

const SWIPE_THRESHOLD_PX = 48;

export function Lightbox({ open, onClose, items, activeIndex, onIndexChange }: LightboxProps) {
  const touchStartX = useRef<number | null>(null);
  const count = items.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const current = items[safeIndex];

  const goPrev = useCallback(() => {
    if (count > 1) onIndexChange((safeIndex - 1 + count) % count);
  }, [count, onIndexChange, safeIndex]);

  const goNext = useCallback(() => {
    if (count > 1) onIndexChange((safeIndex + 1) % count);
  }, [count, onIndexChange, safeIndex]);

  useEffect(() => {
    if (!open || count <= 1) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [count, goNext, goPrev, open]);

  useEffect(() => {
    if (!open || count <= 1) return;
    const neighbours = [items[(safeIndex - 1 + count) % count], items[(safeIndex + 1) % count]];
    neighbours.forEach((item) => {
      if (!item) return;
      const resolved = resolveImageSrc(item.src);
      if (resolved.length > 0) {
        const preloader = new window.Image();
        preloader.src = resolved;
      }
    });
  }, [count, items, open, safeIndex]);

  if (!current) return null;

  return (
    <Modal open={open} onClose={onClose} title={current.title ?? current.alt} size="xl" hideHeader>
      <div
        className={styles.root}
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(event) => {
          if (touchStartX.current === null) return;
          const endX = event.changedTouches[0]?.clientX ?? touchStartX.current;
          const delta = endX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) {
            if (delta > 0) goPrev();
            else goNext();
          }
        }}
      >
        <div className={styles.topBar}>
          <Text size="sm" tone="muted" measure={false}>
            {count > 0 ? `${String(safeIndex + 1)} of ${String(count)}` : ''}
          </Text>
          <IconButton icon={X} aria-label="Close image viewer" variant="quiet" onClick={onClose} />
        </div>

        <div className={styles.stage}>
          {count > 1 ? (
            <IconButton
              icon={ChevronLeft}
              aria-label="Previous image"
              className={styles.navPrev}
              onClick={goPrev}
            />
          ) : (
            <span className={styles.navPrev} />
          )}

          <div className={styles.imageWrap}>
            <SmartImage
              src={current.src}
              fallbackSrc={current.fallbackSrc}
              alt={current.alt}
              aspectRatio="16 / 10"
              objectFit="contain"
              loading="eager"
            />
          </div>

          {count > 1 ? (
            <IconButton
              icon={ChevronRight}
              aria-label="Next image"
              className={styles.navNext}
              onClick={goNext}
            />
          ) : (
            <span className={styles.navNext} />
          )}
        </div>

        {current.title || current.caption ? (
          <div className={styles.captionBar}>
            {current.title ? (
              <Heading as="h3" size="lg">
                {current.title}
              </Heading>
            ) : null}
            {current.caption ? (
              <Text size="sm" tone="muted">
                {current.caption}
              </Text>
            ) : null}
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
