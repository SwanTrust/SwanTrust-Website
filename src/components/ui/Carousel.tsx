import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { cn } from '@/lib/cn';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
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

const SLIDE_OFFSET_PX = 24;

export function Carousel({ slides, ariaLabel, autoPlayIntervalMs, className }: CarouselProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [hasTransitioned, setHasTransitioned] = useState(false);
  const [isPausedByHoverOrFocus, setIsPausedByHoverOrFocus] = useState(false);
  const [isUserPaused, setIsUserPaused] = useState(false);
  const { prefersReducedMotion } = useEditorialMotion();

  const count = slides.length;
  const safeIndex = count > 0 ? index % count : 0;
  const activeSlide = slides[safeIndex];

  const goPrev = useCallback(() => {
    if (count > 1) {
      setHasTransitioned(true);
      setDirection(-1);
      setIndex((prev) => (prev - 1 + count) % count);
    }
  }, [count]);

  const goNext = useCallback(() => {
    if (count > 1) {
      setHasTransitioned(true);
      setDirection(1);
      setIndex((prev) => (prev + 1) % count);
    }
  }, [count]);

  const goToIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx === safeIndex) return;
      setHasTransitioned(true);
      setDirection(targetIdx > safeIndex ? 1 : -1);
      setIndex(targetIdx);
    },
    [safeIndex],
  );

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

  const isPaused = isPausedByHoverOrFocus || isUserPaused;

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
        <motion.div
          key={activeSlide.id}
          initial={
            !hasTransitioned || prefersReducedMotion
              ? false
              : { opacity: 0, x: direction * SLIDE_OFFSET_PX }
          }
          animate={{ opacity: 1, x: 0 }}
          transition={{
            duration: prefersReducedMotion ? MOTION_DURATION.instant : MOTION_DURATION.base,
            ease: EDITORIAL_EASE,
          }}
        >
          {activeSlide.content}
        </motion.div>
      </div>

      {count > 1 ? (
        <>
          {autoPlayIntervalMs && !prefersReducedMotion ? (
            <div className={styles.progressTrack} aria-hidden="true">
              {shouldAutoPlay ? (
                <motion.div
                  key={`${activeSlide.id}-timer`}
                  className={styles.progressFill}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: autoPlayIntervalMs / 1000, ease: 'linear' }}
                />
              ) : (
                <div className={styles.progressPaused} />
              )}
            </div>
          ) : null}

          <div className={styles.controls}>
            <div className={styles.dots} role="group" aria-label="Slide selection">
              {slides.map((slide, slideIdx) => (
                <button
                  key={slide.id}
                  type="button"
                  className={cn(styles.dot, slideIdx === safeIndex && styles.dotActive)}
                  aria-label={`Slide ${String(slideIdx + 1)} of ${String(count)}: ${slide.label}`}
                  aria-current={slideIdx === safeIndex ? 'true' : undefined}
                  onClick={() => goToIndex(slideIdx)}
                />
              ))}
              {autoPlayIntervalMs && isPaused ? (
                <span className={styles.pauseStatus}>Paused</span>
              ) : null}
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
              <IconButton
                icon={ChevronLeft}
                size="sm"
                aria-label="Previous slide"
                onClick={goPrev}
              />
              <IconButton icon={ChevronRight} size="sm" aria-label="Next slide" onClick={goNext} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
