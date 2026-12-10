import {
  ChevronRight,
  Eye,
  ExternalLink,
  LogOut,
  Menu,
  RotateCcw,
  UploadCloud,
} from 'lucide-react';
import { Button, Icon, IconButton, Tag } from '@/components/ui';
import styles from './AdminShell.module.css';

export type AdminPublishStatus = 'live' | 'draft' | 'failed';

interface AdminTopBarProps {
  breadcrumbLabel: string;
  hasUnsavedChanges: boolean;
  publishStatus?: AdminPublishStatus;
  previewOpen: boolean;
  onTogglePreview: () => void;
  onToggleMobileMenu: () => void;
  onRequestDiscard: () => void;
  onPublish: () => void;
  onSignOut: () => void;
}

export function AdminTopBar({
  breadcrumbLabel,
  hasUnsavedChanges,
  publishStatus = hasUnsavedChanges ? 'draft' : 'live',
  previewOpen,
  onTogglePreview,
  onToggleMobileMenu,
  onRequestDiscard,
  onPublish,
  onSignOut,
}: AdminTopBarProps) {
  const statusTag =
    publishStatus === 'failed'
      ? { tone: 'warning' as const, label: 'Publish failed' }
      : hasUnsavedChanges
        ? { tone: 'warning' as const, label: 'Unsaved draft' }
        : { tone: 'leaf' as const, label: 'Live & in sync' };

  return (
    <header className={styles.topBar}>
      <div className={styles.topLeft}>
        <div className={styles.mobileMenuBtn}>
          <IconButton
            icon={Menu}
            aria-label="Open admin navigation"
            variant="secondary"
            size="sm"
            onClick={onToggleMobileMenu}
          />
        </div>

        <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
          <span>Admin</span>
          <Icon icon={ChevronRight} size="xs" />
          <strong>{breadcrumbLabel}</strong>
        </nav>

        <Tag tone={statusTag.tone} size="sm">
          {statusTag.label}
        </Tag>
      </div>

      <div className={styles.topActions}>
        <Button
          size="sm"
          variant={previewOpen ? 'primary' : 'secondary'}
          leftIcon={Eye}
          onClick={onTogglePreview}
        >
          {previewOpen ? 'Hide Preview' : 'Preview'}
        </Button>

        <Button
          as="a"
          href="#/"
          target="_blank"
          rel="noopener noreferrer"
          size="sm"
          variant="quiet"
          rightIcon={ExternalLink}
        >
          Open Site
        </Button>

        <Button
          size="sm"
          variant="secondary"
          leftIcon={RotateCcw}
          disabled={!hasUnsavedChanges}
          onClick={onRequestDiscard}
        >
          Discard
        </Button>

        <Button
          size="sm"
          variant="primary"
          leftIcon={UploadCloud}
          disabled={!hasUnsavedChanges}
          onClick={onPublish}
        >
          Publish changes
        </Button>

        <IconButton
          icon={LogOut}
          aria-label="Lock admin workspace"
          variant="quiet"
          size="sm"
          onClick={onSignOut}
        />
      </div>
    </header>
  );
}
