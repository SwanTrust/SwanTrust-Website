import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './Typography.module.css';

export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
export type HeadingSize = 'display' | '2xl' | 'xl' | 'lg';
export type TypographyTone = 'default' | 'muted' | 'navy' | 'leaf' | 'inverse';

export interface HeadingProps {
  as?: HeadingLevel;
  size?: HeadingSize;
  tone?: TypographyTone;
  id?: string;
  children: ReactNode;
  className?: string;
}

const SIZE_CLASS: Record<HeadingSize, string | undefined> = {
  display: styles.headingDisplay,
  '2xl': styles.heading2xl,
  xl: styles.headingXl,
  lg: styles.headingLg,
};

const TONE_CLASS: Record<TypographyTone, string | undefined> = {
  default: styles.toneDefault,
  muted: styles.toneMuted,
  navy: styles.toneNavy,
  leaf: styles.toneLeaf,
  inverse: styles.toneInverse,
};

const DEFAULT_SIZE_BY_TAG: Record<HeadingLevel, HeadingSize> = {
  h1: 'display',
  h2: '2xl',
  h3: 'xl',
  h4: 'lg',
};

export function Heading({
  as = 'h2',
  size,
  tone = 'default',
  id,
  children,
  className,
}: HeadingProps) {
  const Tag = as;
  const resolvedSize = size ?? DEFAULT_SIZE_BY_TAG[as];
  return (
    <Tag
      id={id}
      className={cn(styles.heading, SIZE_CLASS[resolvedSize], TONE_CLASS[tone], className)}
    >
      {children}
    </Tag>
  );
}
