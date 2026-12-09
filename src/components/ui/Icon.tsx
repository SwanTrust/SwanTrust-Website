import type { LucideIcon } from 'lucide-react';

export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const ICON_PX: Record<IconSize, number> = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
};

const DEFAULT_STROKE_WIDTH = 1.75;

export interface IconProps {
  icon: LucideIcon;
  size?: IconSize;
  strokeWidth?: number;
  label?: string;
  className?: string;
}

export function Icon({
  icon: LucideComponent,
  size = 'sm',
  strokeWidth = DEFAULT_STROKE_WIDTH,
  label,
  className,
}: IconProps) {
  return (
    <LucideComponent
      size={ICON_PX[size]}
      strokeWidth={strokeWidth}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  );
}
