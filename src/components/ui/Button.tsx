import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { Icon } from './Icon';
import styles from './Button.module.css';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'link';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonSharedProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  leftIcon?: LucideIcon;
  rightIcon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

type ButtonAsButton = ButtonSharedProps & {
  as?: 'button';
  buttonRef?: Ref<HTMLButtonElement>;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ButtonSharedProps>;

type ButtonAsAnchor = ButtonSharedProps & {
  as: 'a';
  href: string;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof ButtonSharedProps>;

export type ButtonProps = ButtonAsButton | ButtonAsAnchor;

const VARIANT_CLASS: Record<ButtonVariant, string | undefined> = {
  primary: styles.variantPrimary,
  secondary: styles.variantSecondary,
  quiet: styles.variantQuiet,
  link: styles.variantLink,
};

const SIZE_CLASS: Record<ButtonSize, string | undefined> = {
  sm: styles.sizeSm,
  md: styles.sizeMd,
  lg: styles.sizeLg,
};

const SHARED_KEY_SET = new Set<string>([
  'as',
  'buttonRef',
  'variant',
  'size',
  'loading',
  'disabled',
  'leftIcon',
  'rightIcon',
  'children',
  'className',
]);

function stripSharedProps(source: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(source).filter(([key]) => !SHARED_KEY_SET.has(key)));
}

export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    loading = false,
    disabled = false,
    leftIcon,
    rightIcon,
    children,
    className,
  } = props;

  const isDisabled = disabled || loading;
  const classes = cn(
    styles.base,
    VARIANT_CLASS[variant],
    variant !== 'link' && SIZE_CLASS[size],
    isDisabled && styles.disabled,
    className,
  );

  const content = (
    <>
      {loading ? (
        <Loader2 size={16} strokeWidth={1.75} className={styles.spinner} aria-hidden="true" />
      ) : leftIcon ? (
        <Icon icon={leftIcon} size={size === 'lg' ? 'md' : 'sm'} />
      ) : null}
      <span>{children}</span>
      {!loading && rightIcon ? <Icon icon={rightIcon} size={size === 'lg' ? 'md' : 'sm'} /> : null}
    </>
  );

  if (props.as === 'a') {
    const anchorRest = stripSharedProps(props) as AnchorHTMLAttributes<HTMLAnchorElement>;
    const { onClick, tabIndex, ...rest } = anchorRest;
    return (
      <a
        {...rest}
        className={classes}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={isDisabled ? -1 : tabIndex}
        onClick={(event) => {
          if (isDisabled) {
            event.preventDefault();
            return;
          }
          onClick?.(event);
        }}
      >
        {content}
      </a>
    );
  }

  const buttonRest = stripSharedProps(props) as ButtonHTMLAttributes<HTMLButtonElement>;
  const { type = 'button', ...rest } = buttonRest;
  return (
    <button
      ref={props.buttonRef}
      {...rest}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={classes}
    >
      {content}
    </button>
  );
}
