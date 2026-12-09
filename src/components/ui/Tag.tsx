import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';
import styles from './Tag.module.css';

export type TagTone = 'neutral' | 'navy' | 'leaf' | 'sky' | 'warning';
export type TagSize = 'sm' | 'md';

export interface TagProps {
  children: ReactNode;
  tone?: TagTone;
  size?: TagSize;
  icon?: LucideIcon;
  className?: string;
}

const TONE_CLASS: Record<TagTone, string | undefined> = {
  neutral: styles.toneNeutral,
  navy: styles.toneNavy,
  leaf: styles.toneLeaf,
  sky: styles.toneSky,
  warning: styles.toneWarning,
};

const SIZE_CLASS: Record<TagSize, string | undefined> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
};

export function Tag({ children, tone = 'neutral', size = 'sm', icon, className }: TagProps) {
  return (
    <span className={cn(styles.tag, TONE_CLASS[tone], SIZE_CLASS[size], className)}>
      {icon ? <Icon icon={icon} size="xs" /> : null}
      <span>{children}</span>
    </span>
  );
}
