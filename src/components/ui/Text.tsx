import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { TypographyTone } from './Heading';
import styles from './Typography.module.css';

export type TextElement = 'p' | 'span' | 'div' | 'blockquote';
export type TextSize = 'xs' | 'sm' | 'base' | 'lg';
export type TextWeight = 'regular' | 'medium' | 'semibold';

export interface TextProps {
  as?: TextElement;
  size?: TextSize;
  tone?: TypographyTone;
  weight?: TextWeight;
  measure?: boolean;
  id?: string;
  children: ReactNode;
  className?: string;
}

const SIZE_CLASS: Record<TextSize, string | undefined> = {
  xs: styles.textXs,
  sm: styles.textSm,
  base: styles.textBase,
  lg: styles.textLg,
};

const TONE_CLASS: Record<TypographyTone, string | undefined> = {
  default: styles.toneDefault,
  muted: styles.toneMuted,
  navy: styles.toneNavy,
  leaf: styles.toneLeaf,
  inverse: styles.toneInverse,
};

const WEIGHT_CLASS: Record<TextWeight, string | undefined> = {
  regular: styles.weightRegular,
  medium: styles.weightMedium,
  semibold: styles.weightSemibold,
};

export function Text({
  as = 'p',
  size = 'base',
  tone = 'default',
  weight = 'regular',
  measure = true,
  id,
  children,
  className,
}: TextProps) {
  const Tag = as;
  return (
    <Tag
      id={id}
      className={cn(
        styles.text,
        SIZE_CLASS[size],
        TONE_CLASS[tone],
        WEIGHT_CLASS[weight],
        measure && styles.measure,
        className,
      )}
    >
      {children}
    </Tag>
  );
}
