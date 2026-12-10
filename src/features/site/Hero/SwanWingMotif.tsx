import { motion } from 'framer-motion';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';

interface SwanWingMotifProps {
  className?: string;
}

const PATH_DURATION_S = 0.85;

const WING_ARCS = [
  {
    id: 'arc-navy',
    d: 'M28 244 C 110 228, 178 134, 344 56',
    stroke: 'var(--color-navy)',
    strokeWidth: 2.5,
    opacity: 0.22,
    delay: 0.1,
  },
  {
    id: 'arc-slate',
    d: 'M52 272 C 144 246, 224 166, 386 98',
    stroke: 'var(--color-ink)',
    strokeWidth: 2,
    opacity: 0.16,
    delay: 0.22,
  },
  {
    id: 'arc-darkgold',
    d: 'M96 292 C 186 266, 266 202, 398 152',
    stroke: 'var(--color-dark-gold)',
    strokeWidth: 2,
    opacity: 0.28,
    delay: 0.34,
  },
] as const;

export function SwanWingMotif({ className }: SwanWingMotifProps) {
  const { prefersReducedMotion } = useEditorialMotion();

  return (
    <svg viewBox="0 0 420 320" fill="none" aria-hidden="true" className={className}>
      {WING_ARCS.map((arc) => (
        <motion.path
          key={arc.id}
          d={arc.d}
          pathLength={1}
          stroke={arc.stroke}
          strokeWidth={arc.strokeWidth}
          strokeLinecap="round"
          strokeDasharray="1"
          initial={
            prefersReducedMotion
              ? { strokeDashoffset: 0, opacity: 0 }
              : { strokeDashoffset: 1, opacity: 0 }
          }
          animate={{ strokeDashoffset: 0, opacity: arc.opacity }}
          transition={
            prefersReducedMotion
              ? { duration: MOTION_DURATION.reducedFade, ease: EDITORIAL_EASE }
              : { duration: PATH_DURATION_S, delay: arc.delay, ease: EDITORIAL_EASE }
          }
        />
      ))}
    </svg>
  );
}
