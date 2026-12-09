import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { useFieldContext } from './FieldContext';
import styles from './Form.module.css';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { id, invalid, required, rows = 4, 'aria-describedby': ariaDescribedBy, className, ...rest },
  ref,
) {
  const field = useFieldContext();
  const isInvalid = invalid ?? field?.hasError ?? false;
  const resolvedDescribedBy = ariaDescribedBy ?? field?.describedBy;

  return (
    <textarea
      {...rest}
      ref={ref}
      id={id ?? field?.inputId}
      rows={rows}
      required={required ?? field?.required}
      aria-invalid={isInvalid || undefined}
      aria-describedby={resolvedDescribedBy}
      className={cn(styles.control, styles.textarea, isInvalid && styles.controlError, className)}
    />
  );
});
