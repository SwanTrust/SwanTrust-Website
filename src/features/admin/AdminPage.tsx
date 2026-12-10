import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button, Icon, IconButton, Modal, Text, useToast } from '@/components/ui';
import { getPublishingConfig } from '@/config/publishing';
import { cn } from '@/lib/cn';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import { useContentStore } from '@/store/contentStore';
import { getAdminBreadcrumb } from './adminNav';
import { AdminPreviewPane } from './AdminPreviewPane';
import { AdminRoutes } from './AdminRoutes';
import styles from './AdminShell.module.css';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopBar, type AdminPublishStatus } from './AdminTopBar';
import { AdminDeviceGate } from './auth/AdminDeviceGate';
import {
  getDeviceKeyMetadata,
  getKeyExpiryStatus,
  isDeviceUnlocked,
  lockDevice,
  subscribeVaultLockState,
} from './auth/keyVault';
import { PublishingProvider } from './PublishingContext';
import { usePublishing } from './publishingContextDef';
import { PublishProgressModal } from './PublishProgressPanel';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function AdminWorkspaceShell() {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [expiryBanner, setExpiryBanner] = useState<{
    isExpired: boolean;
    daysRemaining: number | null;
  } | null>(null);
  const mobileSidebarRef = useRef<HTMLElement>(null);
  const location = useLocation();
  const { showToast } = useToast();
  const { prefersReducedMotion } = useEditorialMotion();

  const {
    draft,
    hasUnsavedChanges,
    remoteLiveConflict,
    keepMyDraftOnConflict,
    loadLiveIntoDraft,
    storageError,
    clearStorageError,
    discardDraft,
  } = useContentStore();

  const {
    isPublishing,
    publishProgress,
    openPublishModal,
    refreshLiveContent,
    resumeIfPending,
  } = usePublishing();

  useEffect(() => {
    void refreshLiveContent();
    void resumeIfPending();
    void getDeviceKeyMetadata()
      .then((meta) => {
        if (!meta) return;
        const expiry = getKeyExpiryStatus(meta.expiresAt);
        if (expiry.isExpired || expiry.isExpiringSoon) {
          setExpiryBanner({
            isExpired: expiry.isExpired,
            daysRemaining: expiry.daysRemaining,
          });
        }
      })
      .catch(() => undefined);
  }, [refreshLiveContent, resumeIfPending]);

  useEffect(() => {
    const config = getPublishingConfig();
    const timeoutMs = Math.max(1, config.autoLockMinutes) * 60 * 1000;
    let timer = window.setTimeout(() => {
      lockDevice();
    }, timeoutMs);

    const resetTimer = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        lockDevice();
      }, timeoutMs);
    };

    const events: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll', 'mousemove'];
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    window.addEventListener('pagehide', lockDevice);

    return () => {
      window.clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
      window.removeEventListener('pagehide', lockDevice);
    };
  }, []);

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

  const resolvedPublishStatus: AdminPublishStatus = isPublishing
    ? 'publishing'
    : publishProgress?.stage === 'failed'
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
          isPublishing={isPublishing}
          publishStatus={resolvedPublishStatus}
          previewOpen={previewOpen}
          onTogglePreview={() => setPreviewOpen((prev) => !prev)}
          onToggleMobileMenu={() => setMobileNavOpen(true)}
          onRequestDiscard={() => setConfirmDiscardOpen(true)}
          onPublish={openPublishModal}
          onLock={lockDevice}
        />

        {storageError ? (
          <div role="alert" className={styles.quotaBanner}>
            <span>{storageError}</span>
            <Button size="sm" variant="quiet" onClick={clearStorageError}>
              Dismiss
            </Button>
          </div>
        ) : null}

        {expiryBanner ? (
          <div role="status" className={styles.liveBanner}>
            <div className={styles.bannerActions}>
              <Icon icon={AlertTriangle} size="sm" />
              <span>
                {expiryBanner.isExpired
                  ? 'This device’s GitHub key has expired. Replace it to keep publishing.'
                  : `This device’s GitHub key expires in ${String(expiryBanner.daysRemaining ?? 0)} day(s).`}
              </span>
            </div>
            <Link to="/admin/publishing">Open Publishing Access</Link>
          </div>
        ) : null}

        {remoteLiveConflict ? (
          <div role="status" className={styles.liveBanner}>
            <div className={styles.bannerActions}>
              <Icon icon={AlertTriangle} size="sm" />
              <span>The live website has changed since you started this draft.</span>
            </div>
            <div className={styles.bannerActions}>
              <Button size="sm" variant="secondary" onClick={keepMyDraftOnConflict}>
                Keep my draft
              </Button>
              <Button
                size="sm"
                variant="primary"
                onClick={() => {
                  loadLiveIntoDraft();
                  showToast({ title: 'Loaded latest live content into draft', variant: 'info' });
                }}
              >
                Load live content
              </Button>
            </div>
          </div>
        ) : null}

        {isPublishing ? (
          <div role="status" className={styles.infoBanner}>
            <span>
              Publishing is running. Editing is paused until the Vercel build check finishes.
            </span>
            <Button size="sm" variant="secondary" onClick={openPublishModal}>
              View progress
            </Button>
          </div>
        ) : null}

        <div className={cn(styles.workspace, previewOpen && styles.workspaceSplit)}>
          <main className={styles.editorCanvas}>
            <fieldset disabled={isPublishing} className={styles.editorFieldset}>
              <AdminRoutes />
            </fieldset>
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
        description="Your draft changes will be reverted to match the current live site."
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

      <PublishProgressModal />
    </div>
  );
}

export function AdminPage() {
  const [unlocked, setUnlocked] = useState(() => isDeviceUnlocked());
  const draft = useContentStore((s) => s.draft);

  useEffect(() => {
    setUnlocked(isDeviceUnlocked());
    return subscribeVaultLockState((next) => setUnlocked(next));
  }, []);

  if (!unlocked) {
    return (
      <AdminDeviceGate
        trustName={draft.settings.trustName}
        logoImage={draft.settings.logoImage}
        onUnlocked={() => setUnlocked(true)}
      />
    );
  }

  return (
    <PublishingProvider>
      <AdminWorkspaceShell />
    </PublishingProvider>
  );
}

export default AdminPage;
