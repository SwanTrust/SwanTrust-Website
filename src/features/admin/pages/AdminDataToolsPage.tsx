import { useRef, useState, type FormEvent } from 'react';
import { Download, Info, KeyRound, RotateCcw, Upload } from 'lucide-react';
import {
  Button,
  Field,
  Icon,
  Modal,
  Switch,
  Tag,
  Text,
  TextInput,
  useToast,
} from '@/components/ui';
import type { ContentSnapshot } from '@/lib/storage';
import { useContentStore, type ImportParseOutcome } from '@/store/contentStore';
import { resetCustomPasscode, updateCustomPasscode } from '../auth/adminAuth';
import { EditorPage, EditorSection, FormActions } from '../components';
import styles from './AdminPages.module.css';

export function AdminDataToolsPage() {
  const {
    snapshots,
    restoreSnapshot,
    buildExportJson,
    validateImportPayload,
    applyImport,
    resetToDefaults,
  } = useContentStore();

  const [includeImages, setIncludeImages] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<{
    imported: number;
    skipped: Array<{ name: string; reason: string }>;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<Extract<
    ImportParseOutcome,
    { ok: true }
  > | null>(null);
  const [pendingRestore, setPendingRestore] = useState<ContentSnapshot | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [nextPasscode, setNextPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [passError, setPassError] = useState<string | undefined>();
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
      showToast({ title: 'Backup JSON downloaded', variant: 'success' });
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

  const handlePasscodeSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (nextPasscode.trim().length < 4) {
      setPassError('Passcode should be at least 4 characters.');
      return;
    }
    if (nextPasscode !== confirmPasscode) {
      setPassError('Passcodes do not match.');
      return;
    }
    setPassError(undefined);
    await updateCustomPasscode(nextPasscode);
    setNextPasscode('');
    setConfirmPasscode('');
    showToast({ title: 'Admin passcode updated locally', variant: 'success' });
  };

  return (
    <EditorPage
      title="Data Tools & Security"
      description="Export or import JSON backups, restore published snapshots, reset to defaults, or update the demo passcode."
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

      <EditorSection title={`Published Snapshots (${String(snapshots.length)} / 10)`}>
        {snapshots.length === 0 ? (
          <Text size="sm" tone="muted">
            No snapshots yet. A snapshot is saved whenever you publish changes.
          </Text>
        ) : (
          <div className={styles.checklist}>
            {snapshots.map((snap) => (
              <div key={snap.id} className={styles.checkRow}>
                <div className={styles.checkMeta}>
                  <Text as="span" size="sm" weight="semibold" measure={false}>
                    {new Date(snap.publishedAt).toLocaleString()}
                  </Text>
                  <Tag tone="neutral" size="sm">
                    {snap.note}
                  </Tag>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={RotateCcw}
                  onClick={() => setPendingRestore(snap)}
                >
                  Restore to draft
                </Button>
              </div>
            ))}
          </div>
        )}
      </EditorSection>

      <EditorSection title="Change Admin Passcode">
        <div className={styles.alertBox} role="note">
          <Icon icon={Info} size="sm" />
          <div>
            This client-side passcode gate is a convenience measure for a front-end-only demo, not
            server-grade security.
          </div>
        </div>
        <form className={styles.stack} onSubmit={(e) => void handlePasscodeSubmit(e)}>
          <div className={styles.gridTwo}>
            <Field
              label="New passcode"
              hint="Stored as a SHA-256 hash in localStorage."
              error={passError}
            >
              <TextInput
                type="password"
                value={nextPasscode}
                onChange={(e) => setNextPasscode(e.target.value)}
                placeholder="Minimum 4 characters"
              />
            </Field>
            <Field label="Confirm new passcode">
              <TextInput
                type="password"
                value={confirmPasscode}
                onChange={(e) => setConfirmPasscode(e.target.value)}
                placeholder="Re-enter passcode"
              />
            </Field>
          </div>
          <FormActions>
            <Button
              type="button"
              variant="quiet"
              leftIcon={RotateCcw}
              onClick={() => {
                resetCustomPasscode();
                showToast({ title: 'Reverted to default passcode', variant: 'info' });
              }}
            >
              Reset passcode
            </Button>
            <Button type="submit" variant="primary" leftIcon={KeyRound}>
              Save passcode
            </Button>
          </FormActions>
        </form>
      </EditorSection>

      <EditorSection title="Reset All Content">
        <div>
          <Button
            variant="secondary"
            leftIcon={RotateCcw}
            onClick={() => setConfirmResetOpen(true)}
          >
            Reset to seeded defaults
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
              Embedded images: {pendingImport.summary.embeddedImagesCount}.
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
        open={pendingRestore !== null}
        onClose={() => setPendingRestore(null)}
        title="Restore snapshot to draft?"
        size="sm"
      >
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setPendingRestore(null)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (pendingRestore && restoreSnapshot(pendingRestore.id)) {
                showToast({ title: 'Snapshot loaded into draft', variant: 'success' });
              }
              setPendingRestore(null);
            }}
          >
            Load into draft
          </Button>
        </div>
      </Modal>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset all content to defaults?"
        size="sm"
      >
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              resetToDefaults();
              setConfirmResetOpen(false);
              showToast({ title: 'Reset to seeded defaults', variant: 'info' });
            }}
          >
            Reset to defaults
          </Button>
        </div>
      </Modal>
    </EditorPage>
  );
}
