import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import {
  EDITORIAL_EASE,
  MOTION_DURATION,
  REDUCED_REVEAL_VIEWPORT,
  REVEAL_VIEWPORT,
  type RevealDirection,
  useEditorialMotion,
} from '@/lib/motion';
import styles from './Reveal.module.css';

export interface RevealProps {
  children: ReactNode;
  direction?: RevealDirection;
  delay?: number;
  className?: string;
}

export function Reveal({ children, direction = 'up', delay = 0, className }: RevealProps) {
  const { prefersReducedMotion, revealVariants } = useEditorialMotion();

  return (
    <motion.div
      variants={revealVariants(direction, delay)}
      initial="hidden"
      whileInView="visible"
      viewport={prefersReducedMotion ? REDUCED_REVEAL_VIEWPORT : REVEAL_VIEWPORT}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface RevealGroupProps {
  children: ReactNode;
  staggerSeconds?: number;
  className?: string;
}

export function RevealGroup({ children, staggerSeconds = 0.08, className }: RevealGroupProps) {
  const { prefersReducedMotion, staggerVariants } = useEditorialMotion();

  return (
    <motion.div
      variants={staggerVariants(staggerSeconds)}
      initial="hidden"
      whileInView="visible"
      viewport={prefersReducedMotion ? REDUCED_REVEAL_VIEWPORT : REVEAL_VIEWPORT}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export interface RevealItemProps {
  children: ReactNode;
  direction?: RevealDirection;
  className?: string;
}

export function RevealItem({ children, direction = 'up', className }: RevealItemProps) {
  const { revealVariants } = useEditorialMotion();

  return (
    <motion.div variants={revealVariants(direction, 0)} className={className}>
      {children}
    </motion.div>
  );
}

export interface RevealCurtainProps {
  children: ReactNode;
  className?: string;
}

export function RevealCurtain({ children, className }: RevealCurtainProps) {
  const { prefersReducedMotion } = useEditorialMotion();

  if (prefersReducedMotion) {
    return (
      <motion.div
        className={className}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={REDUCED_REVEAL_VIEWPORT}
        transition={{ duration: MOTION_DURATION.reducedFade, ease: EDITORIAL_EASE }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <div className={cn(styles.curtainRoot, className)}>
      <motion.div
        className={styles.curtainMask}
        initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.7 }}
        whileInView={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
        viewport={REVEAL_VIEWPORT}
        transition={{ duration: MOTION_DURATION.curtain, ease: EDITORIAL_EASE }}
      >
        {children}
      </motion.div>
      <motion.span
        aria-hidden="true"
        className={styles.curtainBlade}
        initial={{ x: '0%', opacity: 0 }}
        whileInView={{ x: '100%', opacity: [0, 1, 1, 0] }}
        viewport={REVEAL_VIEWPORT}
        transition={{ duration: MOTION_DURATION.curtain, ease: EDITORIAL_EASE }}
      />
    </div>
  );
}
