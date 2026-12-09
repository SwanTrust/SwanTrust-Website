import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useFieldContext } from './FieldContext';
import { Icon } from './Icon';
import styles from './Form.module.css';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options?: SelectOption[];
  invalid?: boolean;
  children?: ReactNode;
}

export function Select({
  id,
  options,
  invalid,
  required,
  'aria-describedby': ariaDescribedBy,
  className,
  children,
  ...rest
}: SelectProps) {
  const field = useFieldContext();
  const isInvalid = invalid ?? field?.hasError ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  return (
    <div className={styles.selectWrap}>
      <select
        {...rest}
        id={id ?? field?.inputId}
        required={required ?? field?.required}
        aria-invalid={isInvalid || undefined}
        aria-describedby={resolvedDescribedBy}
        className={cn(styles.control, styles.select, isInvalid && styles.controlError, className)}
      >
        {options
          ? options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))
          : children}
      </select>
      <span className={styles.selectChevron} aria-hidden="true">
        <Icon icon={ChevronDown} size="sm" />
      </span>
    </div>
  );
}
