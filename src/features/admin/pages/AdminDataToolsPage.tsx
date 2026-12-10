import { useRef, useState } from 'react';
import { Download, Info, RotateCcw, Upload } from 'lucide-react';
import {
  Button,
  Icon,
  Modal,
  Switch,
  Text,
  useToast,
} from '@/components/ui';
import { getPublishingConfig } from '@/config/publishing';
import { createGitHubClient } from '@/lib/githubApi';
import { fetchLiveContentFromGitHub } from '@/lib/publishingEngine';
import { useContentStore, type ImportParseOutcome } from '@/store/contentStore';
import { getUnlockedGitHubKey } from '../auth/keyVault';
import { EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

export function AdminDataToolsPage() {
  const {
    buildExportJson,
    validateImportPayload,
    applyImport,
    resetToLive,
  } = useContentStore();

  const [includeImages, setIncludeImages] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [importReport, setImportReport] = useState<{
    imported: number;
    skipped: Array<{ name: string; reason: string }>;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<Extract<
    ImportParseOutcome,
    { ok: true }
  > | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const handleExport = async () => {
    setExporting(true);
    try {
      const json = await buildExportJson(includeImages);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `swan-trust-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast({ title: 'Draft and live JSON backup downloaded', variant: 'success' });
    } finally {
      setExporting(false);
    }
  };

  const handleFilePick = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const outcome = validateImportPayload(text);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (!outcome.ok) {
      showToast({ title: 'Import failed', description: outcome.error, variant: 'error' });
      return;
    }
    setPendingImport(outcome);
  };

  const handleResetToLive = async () => {
    setResetting(true);
    try {
      const token = getUnlockedGitHubKey();
      if (token) {
        try {
          const config = getPublishingConfig();
          const client = createGitHubClient(token, config);
          const { content } = await fetchLiveContentFromGitHub(client, config);
          resetToLive(content);
          setConfirmResetOpen(false);
          showToast({ title: 'Draft reset to live website content', variant: 'info' });
          return;
        } catch {
          // Fall back to currently loaded live content in store if offline.
        }
      }
      resetToLive();
      setConfirmResetOpen(false);
      showToast({ title: 'Draft reset to live content', variant: 'info' });
    } finally {
      setResetting(false);
    }
  };

  return (
    <EditorPage
      title="Data Tools"
      description="Export draft and live content as JSON, import a backup into your draft, or reset your draft to match the live website."
    >
      <EditorSection title="Export & Import Backup">
        <div className={styles.stack}>
          <Switch
            checked={includeImages}
            onCheckedChange={setIncludeImages}
            label="Include uploaded IndexedDB images as embedded data"
          />
          <div className={styles.row}>
            <Button
              variant="primary"
              leftIcon={Download}
              loading={exporting}
              onClick={() => void handleExport()}
            >
              Download JSON backup
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className={styles.hiddenInput}
              onChange={(e) => void handleFilePick(e.target.files?.[0])}
            />
            <Button
              variant="secondary"
              leftIcon={Upload}
              onClick={() => fileInputRef.current?.click()}
            >
              Import JSON backup
            </Button>
          </div>
          {importReport ? (
            <div className={styles.alertBox} role="status">
              <Icon icon={Info} size="sm" />
              <div className={styles.stack}>
                <strong>
                  Last import: {String(importReport.imported)} image(s) processed and stored
                  {importReport.skipped.length > 0
                    ? `, ${String(importReport.skipped.length)} skipped`
                    : ''}
                  .
                </strong>
                {importReport.skipped.map((item) => (
                  <Text key={`${item.name}-${item.reason}`} size="xs" tone="muted" measure={false}>
                    Skipped {item.name}: {item.reason}
                  </Text>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </EditorSection>

      <EditorSection
        title="Reset Draft to Live"
        description="Discards your local unpublished draft and loads the current live website content into your draft."
      >
        <div>
          <Button
            variant="secondary"
            leftIcon={RotateCcw}
            onClick={() => setConfirmResetOpen(true)}
          >
            Reset draft to live content
          </Button>
        </div>
      </EditorSection>

      <Modal
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        title="Confirm backup import"
        size="sm"
      >
        {pendingImport ? (
          <div className={styles.stack}>
            <Text size="sm">
              Trust: {pendingImport.summary.trustName}. Camps: {pendingImport.summary.campsCount},
              Embedded images: {pendingImport.summary.embeddedImagesCount}. Imported content is
              loaded into your draft only and will not go live until you publish.
            </Text>
            <div className={styles.row}>
              <Button variant="secondary" onClick={() => setPendingImport(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                loading={importing}
                disabled={importing}
                onClick={() => {
                  setImporting(true);
                  void applyImport(pendingImport.bundle).then((res) => {
                    setImporting(false);
                    if (res.ok) {
                      setImportReport({ imported: res.importedImages, skipped: res.skippedImages });
                      const skippedNote =
                        res.skippedImages.length > 0
                          ? `, ${String(res.skippedImages.length)} skipped`
                          : '';
                      showToast({
                        title: 'Backup imported into draft',
                        description: `${String(res.importedImages)} image(s) restored${skippedNote}.`,
                        variant: res.skippedImages.length > 0 ? 'warning' : 'success',
                      });
                    } else {
                      showToast({
                        title: 'Import failed',
                        description: res.error,
                        variant: 'error',
                      });
                    }
                    setPendingImport(null);
                  });
                }}
              >
                {importing ? 'Compressing images...' : 'Import into draft'}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset draft to live content?"
        description="Your local unpublished edits will be replaced with the current live website content."
        size="sm"
      >
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={resetting}
            onClick={() => void handleResetToLive()}
          >
            Reset to live
          </Button>
        </div>
      </Modal>
    </EditorPage>
  );
}
