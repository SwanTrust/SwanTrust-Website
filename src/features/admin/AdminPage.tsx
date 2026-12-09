import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Button, IconButton, Modal, Text, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useContentStore } from '@/store/contentStore';
import { getAdminBreadcrumb } from './adminNav';
import { AdminPreviewPane } from './AdminPreviewPane';
import { AdminRoutes } from './AdminRoutes';
import styles from './AdminShell.module.css';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopBar } from './AdminTopBar';
import { AdminPasscodeGate } from './auth/AdminPasscodeGate';
import { clearAdminSession, hasValidAdminSession } from './auth/adminAuth';

export function AdminPage() {
  const [authenticated, setAuthenticated] = useState(() => hasValidAdminSession());
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const location = useLocation();
  const { showToast } = useToast();

  const { draft, hasUnsavedChanges, storageError, clearStorageError, publishDraft, discardDraft } =
    useContentStore();

  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileNavOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileNavOpen]);

  if (!authenticated) {
    return (
      <AdminPasscodeGate
        trustName={draft.settings.trustName}
        onAuthenticated={() => setAuthenticated(true)}
      />
    );
  }

  const handlePublish = () => {
    const result = publishDraft('Manual admin publish');
    if (result.ok) {
      showToast({
        title: 'Changes published',
        description: 'Live site updated and snapshot saved.',
        variant: 'success',
      });
    } else {
      showToast({
        title: 'Publish failed',
        description: result.error ?? 'Could not save published content.',
        variant: 'error',
      });
    }
  };

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar} aria-label="Admin sidebar">
        <AdminSidebar shortName={draft.settings.shortName} />
      </aside>

      <div className={styles.mainColumn}>
        <AdminTopBar
          breadcrumbLabel={getAdminBreadcrumb(location.pathname)}
          hasUnsavedChanges={hasUnsavedChanges}
          previewOpen={previewOpen}
          onTogglePreview={() => setPreviewOpen((prev) => !prev)}
          onToggleMobileMenu={() => setMobileNavOpen(true)}
          onRequestDiscard={() => setConfirmDiscardOpen(true)}
          onPublish={handlePublish}
          onSignOut={() => {
            clearAdminSession();
            setAuthenticated(false);
          }}
        />

        {storageError ? (
          <div role="alert" className={styles.quotaBanner}>
            <span>{storageError}</span>
            <Button size="sm" variant="quiet" onClick={clearStorageError}>
              Dismiss
            </Button>
          </div>
        ) : null}

        <div className={cn(styles.workspace, previewOpen && styles.workspaceSplit)}>
          <main className={styles.editorCanvas}>
            <AdminRoutes />
          </main>
          {previewOpen ? <AdminPreviewPane draft={draft} /> : null}
        </div>
      </div>

      {mobileNavOpen ? (
        <div
          className={styles.mobileBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile admin navigation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setMobileNavOpen(false);
          }}
        >
          <nav className={styles.mobileSidebar} aria-label="Mobile admin navigation">
            <div className={styles.topActions}>
              <IconButton
                icon={X}
                aria-label="Close admin navigation"
                variant="quiet"
                size="sm"
                onClick={() => setMobileNavOpen(false)}
              />
            </div>
            <AdminSidebar
              shortName={draft.settings.shortName}
              onNavigate={() => setMobileNavOpen(false)}
            />
          </nav>
        </div>
      ) : null}

      <Modal
        open={confirmDiscardOpen}
        onClose={() => setConfirmDiscardOpen(false)}
        title="Discard unpublished draft?"
        description="Your draft changes will be reverted to match the currently published site."
        size="sm"
      >
        <Text size="sm">Any edits made since the last publish will be lost.</Text>
        <div className={styles.topActions}>
          <Button variant="secondary" onClick={() => setConfirmDiscardOpen(false)}>
            Keep editing
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              discardDraft();
              setConfirmDiscardOpen(false);
              showToast({ title: 'Draft changes discarded', variant: 'info' });
            }}
          >
            Discard draft
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default AdminPage;
