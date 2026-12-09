import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { REVEAL_VIEWPORT, type RevealDirection, useEditorialMotion } from '@/lib/motion';

export interface RevealProps {
  children: ReactNode;
  direction?: RevealDirection;
  delay?: number;
  className?: string;
}

export function Reveal({ children, direction = 'up', delay = 0, className }: RevealProps) {
  const { revealVariants } = useEditorialMotion();

  return (
    <motion.div
      variants={revealVariants(direction, delay)}
      initial="hidden"
      whileInView="visible"
      viewport={REVEAL_VIEWPORT}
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
  const { staggerVariants } = useEditorialMotion();

  return (
    <motion.div
      variants={staggerVariants(staggerSeconds)}
      initial="hidden"
      whileInView="visible"
      viewport={REVEAL_VIEWPORT}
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
