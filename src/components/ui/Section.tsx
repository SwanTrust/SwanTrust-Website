import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './Section.module.css';

export type SectionSurface = 'paper' | 'mist' | 'surface' | 'navy' | 'midnight';
export type SectionRhythm = 'compact' | 'default' | 'spacious';

export interface SectionProps {
  id?: string;
  children: ReactNode;
  surface?: SectionSurface;
  rhythm?: SectionRhythm;
  borderTop?: boolean;
  borderBottom?: boolean;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  className?: string;
}

const SURFACE_CLASS: Record<SectionSurface, string | undefined> = {
  paper: styles.surfacePaper,
  mist: styles.surfaceMist,
  surface: styles.surfaceWhite,
  navy: styles.surfaceNavy,
  midnight: styles.surfaceMidnight,
};

const RHYTHM_CLASS: Record<SectionRhythm, string | undefined> = {
  compact: styles.rhythmCompact,
  default: styles.rhythmDefault,
  spacious: styles.rhythmSpacious,
};

export function Section({
  id,
  children,
  surface = 'paper',
  rhythm = 'default',
  borderTop = false,
  borderBottom = false,
  ariaLabel,
  ariaLabelledBy,
  className,
}: SectionProps) {
  return (
    <section
      id={id}
      data-surface={surface}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        styles.section,
        SURFACE_CLASS[surface],
        RHYTHM_CLASS[rhythm],
        borderTop && styles.borderTop,
        borderBottom && styles.borderBottom,
        className,
      )}
    >
      {children}
    </section>
  );
}
