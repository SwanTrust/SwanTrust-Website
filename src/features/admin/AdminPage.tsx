import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { Button, IconButton, Modal, Text, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import { useContentStore } from '@/store/contentStore';
import { getAdminBreadcrumb } from './adminNav';
import { AdminPreviewPane } from './AdminPreviewPane';
import { AdminRoutes } from './AdminRoutes';
import styles from './AdminShell.module.css';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopBar, type AdminPublishStatus } from './AdminTopBar';
import { AdminPasscodeGate } from './auth/AdminPasscodeGate';
import { clearAdminSession, hasValidAdminSession } from './auth/adminAuth';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AdminPage() {
  const [authenticated, setAuthenticated] = useState(() => hasValidAdminSession());
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [publishFailed, setPublishFailed] = useState(false);
  const mobileSidebarRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const { showToast } = useToast();
  const { prefersReducedMotion } = useEditorialMotion();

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
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = mobileSidebarRef.current;
    const timer = window.setTimeout(() => {
      (panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus();
    }, 10);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMobileNavOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus();
    };
  }, [mobileNavOpen]);

  if (!authenticated) {
    return (
      <AdminPasscodeGate
        trustName={draft.settings.trustName}
        logoImage={draft.settings.logoImage}
        onAuthenticated={() => setAuthenticated(true)}
      />
    );
  }

  const handlePublish = () => {
    const result = publishDraft('Manual admin publish');
    if (result.ok) {
      setPublishFailed(false);
      showToast({
        title: 'Changes published',
        description: 'Live site updated and snapshot saved.',
        variant: 'success',
      });
    } else {
      setPublishFailed(true);
      showToast({
        title: 'Publish failed',
        description: result.error ?? 'Could not save published content.',
        variant: 'error',
      });
    }
  };

  const resolvedPublishStatus: AdminPublishStatus = publishFailed
    ? 'failed'
    : hasUnsavedChanges
      ? 'draft'
      : 'live';

  return (
    <div className={cn(styles.shell, previewOpen && styles.shellSplit)}>
      <aside className={styles.sidebar} aria-label="Admin sidebar">
        <AdminSidebar shortName={draft.settings.shortName} />
      </aside>

      <div className={styles.mainColumn}>
        <AdminTopBar
          breadcrumbLabel={getAdminBreadcrumb(location.pathname)}
          hasUnsavedChanges={hasUnsavedChanges}
          publishStatus={resolvedPublishStatus}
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

      <AnimatePresence>
        {mobileNavOpen ? (
          <motion.div
            className={styles.mobileBackdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: prefersReducedMotion ? MOTION_DURATION.instant : MOTION_DURATION.short,
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setMobileNavOpen(false);
            }}
          >
            <motion.nav
              ref={mobileSidebarRef}
              className={styles.mobileSidebar}
              role="dialog"
              aria-modal="true"
              aria-label="Mobile admin navigation"
              tabIndex={-1}
              initial={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? { x: 0 } : { x: '-100%' }}
              transition={{
                duration: prefersReducedMotion ? MOTION_DURATION.instant : MOTION_DURATION.medium,
                ease: EDITORIAL_EASE,
              }}
            >
              <div className={styles.mobileSidebarHeader}>
                <Text size="sm" weight="semibold" tone="navy" measure={false}>
                  Workspace Menu
                </Text>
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
            </motion.nav>
          </motion.div>
        ) : null}
      </AnimatePresence>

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
