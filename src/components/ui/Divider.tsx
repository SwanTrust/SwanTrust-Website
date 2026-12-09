import { cn } from '@/lib/cn';
import styles from './Divider.module.css';

export type DividerOrientation = 'horizontal' | 'vertical';
export type DividerSpacing = 'none' | 'sm' | 'md' | 'lg';

export interface DividerProps {
  orientation?: DividerOrientation;
  spacing?: DividerSpacing;
  className?: string;
}

const SPACING_CLASS: Record<DividerSpacing, string | undefined> = {
  none: styles.spaceNone,
  sm: styles.spaceSm,
  md: styles.spaceMd,
  lg: styles.spaceLg,
};

export function Divider({ orientation = 'horizontal', spacing = 'none', className }: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn(styles.divider, styles.vertical, className)}
      />
    );
  }

  return (
    <hr
      role="separator"
      aria-orientation="horizontal"
      className={cn(styles.divider, styles.horizontal, SPACING_CLASS[spacing], className)}
    />
  );
}
