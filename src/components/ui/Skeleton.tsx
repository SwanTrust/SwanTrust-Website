import { cn } from '@/lib/cn';
import styles from './Skeleton.module.css';

export type SkeletonVariant = 'text' | 'heading' | 'block' | 'circle';

export interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: string;
  height?: string;
  className?: string;
}

const VARIANT_CLASS: Record<SkeletonVariant, string | undefined> = {
  text: styles.text,
  heading: styles.heading,
  block: styles.block,
  circle: styles.circle,
};

export function Skeleton({ variant = 'text', width, height, className }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(styles.skeleton, VARIANT_CLASS[variant], className)}
      style={width || height ? { width, height } : undefined}
    />
  );
}
