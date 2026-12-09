import type { ReactNode } from 'react';
import styles from './AdminBlocks.module.css';

export interface FormActionsProps {
  children: ReactNode;
}

export function FormActions({ children }: FormActionsProps) {
  return <div className={styles.formActions}>{children}</div>;
}
