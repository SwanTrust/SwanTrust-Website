import type { ReactNode } from 'react';
import { Heading, Text } from '@/components/ui';
import styles from './AdminBlocks.module.css';

export interface EditorSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function EditorSection({ title, description, children }: EditorSectionProps) {
  return (
    <section className={styles.sectionCard}>
      <div className={styles.sectionHead}>
        <Heading as="h2" size="lg" tone="navy">
          {title}
        </Heading>
        {description ? (
          <Text size="xs" tone="muted">
            {description}
          </Text>
        ) : null}
      </div>
      {children}
    </section>
  );
}
