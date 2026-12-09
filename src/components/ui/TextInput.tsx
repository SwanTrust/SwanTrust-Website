import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { useFieldContext } from './FieldContext';
import styles from './Form.module.css';

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { id, invalid, required, 'aria-describedby': ariaDescribedBy, className, ...rest },
  ref,
) {
  const field = useFieldContext();
  const isInvalid = invalid ?? field?.hasError ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  return (
    <input
      {...rest}
      ref={ref}
      id={id ?? field?.inputId}
      required={required ?? field?.required}
      aria-invalid={isInvalid || undefined}
      aria-describedby={resolvedDescribedBy}
      className={cn(styles.control, isInvalid && styles.controlError, className)}
    />
  );
});
