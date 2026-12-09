import { memo, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Button, Tag, Text } from '@/components/ui';
import type { SiteContent } from '@/content/schema';
import { SitePage } from '@/features/site/SitePage';
import { PreviewContentProvider } from '@/store/PreviewContentContext';
import styles from './AdminShell.module.css';

interface AdminPreviewPaneProps {
  draft: SiteContent;
}

const PREVIEW_DEBOUNCE_MS = 250;

export const AdminPreviewPane = memo(function AdminPreviewPane({ draft }: AdminPreviewPaneProps) {
  const [debouncedDraft, setDebouncedDraft] = useState<SiteContent>(draft);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedDraft(draft), PREVIEW_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [draft]);

  return (
    <aside aria-label="Live draft preview" className={styles.previewPane}>
      <div className={styles.previewHeader}>
        <div className={styles.topLeft}>
          <Text size="sm" weight="semibold" measure={false}>
            Live Draft Preview
          </Text>
          <Tag tone="sky" size="sm">
            Debounced
          </Tag>
        </div>
        <Button
          as="a"
          href="#/"
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
          variant="quiet"
          rightIcon={ExternalLink}
        >
          New tab
        </Button>
      </div>
      <div className={styles.previewScroll} data-preview-scroll="true">
        <PreviewContentProvider content={debouncedDraft}>
          <SitePage previewMode />
        </PreviewContentProvider>
      </div>
    </aside>
  );
});
