import { useId, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';
import { FieldContext } from './FieldContext';
import { Icon } from './Icon';
import styles from './Form.module.css';

export interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}

export function Field({
  label,
  hint,
  error,
  required = false,
  htmlFor,
  children,
  className,
}: FieldProps) {
  const generatedId = useId();
  const inputId = htmlFor ?? `${generatedId}-input`;
  const hintId = `${generatedId}-hint`;
  const errorId = `${generatedId}-error`;

  const describedByIds: string[] = [];
  if (hint) describedByIds.push(hintId);
  if (error) describedByIds.push(errorId);

  return (
    <FieldContext.Provider
      value={{
        inputId,
        describedBy: describedByIds.length > 0 ? describedByIds.join(' ') : undefined,
        hasError: Boolean(error),
        required,
      }}
    >
      <div className={cn(styles.field, className)}>
        <div className={styles.labelRow}>
          <label htmlFor={inputId} className={styles.label}>
            {label}
            {required ? (
              <span aria-hidden="true" className={styles.requiredMark}>
                *
              </span>
            ) : null}
          </label>
        </div>

        {children}

        {hint ? (
          <p id={hintId} className={styles.hint}>
            {hint}
          </p>
        ) : null}

        {error ? (
          <p id={errorId} role="alert" className={styles.error}>
            <Icon icon={AlertCircle} size="xs" />
            <span>{error}</span>
          </p>
        ) : null}
      </div>
    </FieldContext.Provider>
  );
}
