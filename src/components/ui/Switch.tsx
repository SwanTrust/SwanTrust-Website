import { useId } from 'react';
import { cn } from '@/lib/cn';
import { useFieldContext } from './FieldContext';
import styles from './Form.module.css';

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  id?: string;
  disabled?: boolean;
  'aria-describedby'?: string;
  className?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  id,
  disabled = false,
  'aria-describedby': ariaDescribedBy,
  className,
}: SwitchProps) {
  const field = useFieldContext();
  const generatedId = useId();
  const switchId = id ?? field?.inputId ?? generatedId;
  const labelId = `${switchId}-label`;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  return (
    <div className={cn(styles.switchRow, className)}>
      {label ? (
        <label id={labelId} htmlFor={switchId} className={styles.switchLabel}>
          {label}
        </label>
      ) : null}
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={label ? labelId : undefined}
        aria-describedby={resolvedDescribedBy}
        disabled={disabled}
        className={styles.switchTrack}
        onClick={() => onCheckedChange(!checked)}
      >
        <span className={styles.switchThumb} aria-hidden="true" />
      </button>
    </div>
  );
}
