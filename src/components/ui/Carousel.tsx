import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { cn } from '@/lib/cn';
import { MOTION_DISTANCE, useEditorialMotion } from '@/lib/motion';
import { IconButton } from './IconButton';
import styles from './Carousel.module.css';

export interface CarouselSlide {
  id: string;
  label: string;
  content: ReactNode;
}

export interface CarouselProps {
  slides: CarouselSlide[];
  ariaLabel: string;
  autoPlayIntervalMs?: number;
  className?: string;
}

export function Carousel({ slides, ariaLabel, autoPlayIntervalMs, className }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const [isPausedByHoverOrFocus, setIsPausedByHoverOrFocus] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const { prefersReducedMotion, transition } = useEditorialMotion();

  const count = slides.length;
  const safeIndex = count > 0 ? index % count : 0;
  const activeSlide = slides[safeIndex];

  const goPrev = useCallback(() => {
    if (count > 1) setIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count > 1) setIndex((prev) => (prev + 1) % count);
  }, [count]);

  const shouldAutoPlay =
    Boolean(autoPlayIntervalMs) &&
    count > 1 &&
    !prefersReducedMotion &&
    !isPausedByHoverOrFocus &&
    !isUserPaused;

  useEffect(() => {
    if (!shouldAutoPlay || !autoPlayIntervalMs) return;
    const timer = window.setInterval(goNext, autoPlayIntervalMs);
    return () => window.clearInterval(timer);
  }, [autoPlayIntervalMs, goNext, shouldAutoPlay]);

  if (!activeSlide) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className={cn(styles.carousel, className)}
      onMouseEnter={() => setIsPausedByHoverOrFocus(true)}
      onMouseLeave={() => setIsPausedByHoverOrFocus(false)}
      onFocusCapture={() => setIsPausedByHoverOrFocus(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsPausedByHoverOrFocus(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          goPrev();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          goNext();
        }
      }}
    >
      <div className={styles.viewport} aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSlide.id}
            initial={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: MOTION_DISTANCE.subtle }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: -MOTION_DISTANCE.subtle }
            }
            transition={transition()}
          >
            {activeSlide.content}
          </motion.div>
        </AnimatePresence>
      </div>

      {count > 1 ? (
        <div className={styles.controls}>
          <div className={styles.dots} role="group" aria-label="Slide selection">
            {slides.map((slide, slideIdx) => (
              <button
                key={slide.id}
                type="button"
                className={cn(styles.dot, slideIdx === safeIndex && styles.dotActive)}
                aria-label={`Slide ${String(slideIdx + 1)} of ${String(count)}: ${slide.label}`}
                aria-current={slideIdx === safeIndex ? 'true' : undefined}
                onClick={() => setIndex(slideIdx)}
              />
            ))}
          </div>

          <div className={styles.actions}>
            {autoPlayIntervalMs ? (
              <IconButton
                icon={isUserPaused ? Play : Pause}
                size="sm"
                variant="quiet"
                aria-label={isUserPaused ? 'Resume slide rotation' : 'Pause slide rotation'}
                onClick={() => setIsUserPaused((prev) => !prev)}
              />
            ) : null}
            <IconButton icon={ChevronLeft} size="sm" aria-label="Previous slide" onClick={goPrev} />
            <IconButton icon={ChevronRight} size="sm" aria-label="Next slide" onClick={goNext} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
