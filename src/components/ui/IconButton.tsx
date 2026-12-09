import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ButtonSize } from './Button';
import { Icon } from './Icon';
import styles from './Button.module.css';

export type IconButtonVariant = 'primary' | 'secondary' | 'quiet';

interface IconButtonSharedProps {
  icon: LucideIcon;
  'aria-label': string;
  variant?: IconButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

type IconButtonAsButton = IconButtonSharedProps & {
  as?: 'button';
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof IconButtonSharedProps>;

type IconButtonAsAnchor = IconButtonSharedProps & {
  as: 'a';
  href: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof IconButtonSharedProps>;

export type IconButtonProps = IconButtonAsButton | IconButtonAsAnchor;

const VARIANT_CLASS: Record<IconButtonVariant, string | undefined> = {
  primary: styles.variantPrimary,
  secondary: styles.variantSecondary,
  quiet: styles.variantQuiet,
};

const SIZE_CLASS: Record<ButtonSize, string | undefined> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
};

const SHARED_KEY_SET = new Set<string>([
  'as',
  'icon',
  'aria-label',
  'variant',
  'size',
  'loading',
  'disabled',
  'className',
]);

function stripSharedProps(source: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !SHARED_KEY_SET.has(key)));
}

export function IconButton(props: IconButtonProps) {
  const {
    icon,
    'aria-label': ariaLabel,
    variant = 'secondary',
    size = 'md',
    loading = false,
    disabled = false,
    className,
  } = props;

  const isDisabled = disabled || loading;
  const classes = cn(
    styles.base,
    styles.iconOnly,
    VARIANT_CLASS[variant],
    SIZE_CLASS[size],
    isDisabled && styles.disabled,
    className,
  );

  const inner = loading ? (
    <Loader2 size={16} strokeWidth={1.75} className={styles.spinner} aria-hidden="true" />
  ) : (
    <Icon icon={icon} size={size === 'lg' ? 'md' : 'sm'} />
  );

  if (props.as === 'a') {
    const anchorRest = stripSharedProps(props) as AnchorHTMLAttributes<HTMLAnchorElement>;
    const { onClick, tabIndex, ...rest } = anchorRest;
    return (
      <a
        {...rest}
        aria-label={ariaLabel}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={isDisabled ? -1 : tabIndex}
        className={classes}
        onClick={(event) => {
          if (isDisabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
      >
        {inner}
      </a>
    );
  }

  const buttonRest = stripSharedProps(props) as ButtonHTMLAttributes<HTMLButtonElement>;
  const { type = 'button', ...rest } = buttonRest;
  return (
    <button
      {...rest}
      type={type}
      aria-label={ariaLabel}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={classes}
    >
      {inner}
    </button>
  );
}
