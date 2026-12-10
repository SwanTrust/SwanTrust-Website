import { useEffect, useMemo, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { useEditorialMotion } from '@/lib/motion';

const DEFAULT_COUNT_DURATION_MS = 900;

export interface CountUpProps {
  value: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  locale?: string;
  className?: string;
}

export function CountUp({
  value,
  prefix = '',
  suffix = '',
  durationMs = DEFAULT_COUNT_DURATION_MS,
  locale = 'en-IN',
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.3 });
  const { prefersReducedMotion } = useEditorialMotion();
  const [displayValue, setDisplayValue] = useState<number>(prefersReducedMotion ? value : 0);

  const formatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);

  useEffect(() => {
    if (prefersReducedMotion) {
      setDisplayValue(value);
      return;
    }
    if (!isInView) {
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));

      if (progress < 1) {
        frameId = window.requestAnimationFrame(step);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [durationMs, isInView, prefersReducedMotion, value]);

  const shownValue = prefersReducedMotion ? value : displayValue;

  return (
    <span ref={ref} className={className}>
      {prefix}
      {formatter.format(shownValue)}
      {suffix}
    </span>
  );
}
