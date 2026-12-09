import type { ReactNode } from 'react';
import { Heading, Text } from '@/components/ui';
import styles from './AdminBlocks.module.css';

export interface EditorPageProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export function EditorPage({ title, description, actions, children }: EditorPageProps) {
  return (
    <div className={styles.editorPage}>
      <div className={styles.pageHeader}>
        <div className={styles.pageTitleStack}>
          <Heading as="h1" size="2xl" tone="navy">
            {title}
          </Heading>
          {description ? (
            <Text size="sm" tone="muted">
              {description}
            </Text>
          ) : null}
        </div>
        {actions ? <div className={styles.row}>{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}
