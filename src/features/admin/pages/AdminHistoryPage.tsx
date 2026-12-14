import { useCallback, useEffect, useState } from 'react';
import { Code2, ExternalLink, RefreshCw, RotateCcw } from 'lucide-react';
import { Button, Modal, Tag, Text, useToast } from '@/components/ui';
import { getPublishingConfig } from '@/config/publishing';
import { createGitHubClient, type GitHubCommitDetail } from '@/lib/githubApi';
import { toPlainEnglishGitHubError } from '@/lib/githubErrors';
import { fetchPublishHistory, type PublishHistoryEntry } from '@/lib/publishingEngine';
import { getUnlockedGitHubKey } from '../auth/keyVault';
import { usePublishing } from '../publishingContextDef';
import { EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

export function AdminHistoryPage() {
  const { showToast } = useToast();
  const { isPublishing, startRepublish, startRestore } = usePublishing();

  const [history, setHistory] = useState<PublishHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mainHead, setMainHead] = useState<GitHubCommitDetail | null>(null);
  const [pendingRestore, setPendingRestore] = useState<PublishHistoryEntry | null>(null);
  const [confirmRepublishOpen, setConfirmRepublishOpen] = useState(false);

  const loadHistory = useCallback(async () => {
    const token = getUnlockedGitHubKey();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const config = getPublishingConfig();
      const client = createGitHubClient(token, config);
      const [entries, mainCommit] = await Promise.all([
        fetchPublishHistory(client, config),
        client.getRepoCommit(config.codeBranch).catch(() => null),
      ]);
      setHistory(entries);
      setMainHead(mainCommit);
    } catch (err) {
      setError(toPlainEnglishGitHubError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const config = getPublishingConfig();
  const mainSummary = mainHead
    ? `${mainHead.sha.slice(0, 7)} — ${(mainHead.message.split(/\r?\n/)[0] ?? '').trim()}`
    : 'Unable to read latest main commit right now.';

  return (
    <EditorPage
      title="Version History"
      description="View passed publishes, preview past versions, restore an earlier version, or republish the latest code from main."
      actions={
        <Button
          size="sm"
          variant="secondary"
          leftIcon={RefreshCw}
          loading={loading}
          disabled={isPublishing}
          onClick={() => void loadHistory()}
        >
          Refresh
        </Button>
      }
    >
      <EditorSection
        title="Developer: Republish Latest Code"
        description={`Combines the latest ${config.codeBranch} code with current live content, tests the build, and updates ${config.liveBranch}.`}
      >
        <div className={styles.checkRow}>
          <div className={styles.stack}>
            <Text size="sm" weight="semibold" measure={false}>
              Next {config.codeBranch} commit to include:
            </Text>
            <Text size="xs" tone="muted" measure={false}>
              {mainSummary}
            </Text>
          </div>
          <Button
            variant="secondary"
            leftIcon={Code2}
            disabled={isPublishing || !mainHead}
            onClick={() => setConfirmRepublishOpen(true)}
          >
            Republish latest code
          </Button>
        </div>
      </EditorSection>

      <EditorSection title={`Passed Publishes (${String(history.length)})`}>
        {error ? (
          <div className={styles.alertBox} role="alert">
            <span>{error}</span>
          </div>
        ) : loading ? (
          <Text size="sm" tone="muted">
            Loading version history from GitHub...
          </Text>
        ) : history.length === 0 ? (
          <Text size="sm" tone="muted">
            No passed publish branches found yet.
          </Text>
        ) : (
          <div className={styles.checklist}>
            {history.map((entry) => (
              <div key={entry.branchName} className={styles.checkRow}>
                <div className={styles.stack}>
                  <div className={styles.checkMeta}>
                    <Text as="span" size="sm" weight="semibold" measure={false}>
                      {entry.publishedAt
                        ? new Date(entry.publishedAt).toLocaleString()
                        : entry.branchName}
                    </Text>
                    <Tag tone="neutral" size="sm">
                      {entry.shortSha}
                    </Tag>
                    {entry.codeUpdated ? (
                      <Tag tone="sky" size="sm">
                        code updated
                      </Tag>
                    ) : null}
                    {entry.isLive ? (
                      <Tag tone="leaf" size="sm">
                        Live now
                      </Tag>
                    ) : null}
                  </div>
                  <Text size="xs" tone="muted" measure={false}>
                    {entry.note} ({entry.branchName})
                  </Text>
                </div>

                <div className={styles.row}>
                  {entry.previewUrl ? (
                    <Button
                      as="a"
                      href={entry.previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      size="sm"
                      variant="quiet"
                      rightIcon={ExternalLink}
                    >
                      Preview
                    </Button>
                  ) : null}
                  {!entry.isLive ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={RotateCcw}
                      disabled={isPublishing}
                      onClick={() => setPendingRestore(entry)}
                    >
                      Restore
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </EditorSection>

      <Modal
        open={pendingRestore !== null}
        onClose={() => setPendingRestore(null)}
        title="Restore this version to live?"
        size="sm"
      >
        {pendingRestore ? (
          <div className={styles.stack}>
            <Text size="sm">
              This brings back the code AND content from that time. Anything published after it
              will no longer be live, but stays saved in history.
            </Text>
            <Text size="xs" tone="muted" measure={false}>
              Version: {pendingRestore.shortSha} — {pendingRestore.note}
            </Text>
            <div className={styles.row}>
              <Button variant="secondary" onClick={() => setPendingRestore(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                disabled={isPublishing}
                onClick={() => {
                  const target = pendingRestore;
                  setPendingRestore(null);
                  void startRestore({
                    targetSha: target.commitSha,
                    branchName: target.branchName,
                    note: target.note,
                  }).then((outcome) => {
                    if (outcome.ok) {
                      void loadHistory();
                    } else if (outcome.errorMessage) {
                      showToast({
                        title: 'Restore failed',
                        description: outcome.errorMessage,
                        variant: 'error',
                      });
                    }
                  });
                }}
              >
                Restore to live
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={confirmRepublishOpen}
        onClose={() => setConfirmRepublishOpen(false)}
        title="Republish latest code from main?"
        size="sm"
      >
        <div className={styles.stack}>
          <Text size="sm">
            A new publish branch will be created from {config.liveBranch}, merged with{' '}
            {config.codeBranch}, tested on{' '}
            {config.host === 'cloudflare' ? 'Cloudflare Workers' : 'Vercel'}, and promoted to{' '}
            {config.liveBranch}.
          </Text>
          <Text size="xs" tone="muted" measure={false}>
            Commit to include: {mainSummary}
          </Text>
          <div className={styles.row}>
            <Button variant="secondary" onClick={() => setConfirmRepublishOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={isPublishing}
              onClick={() => {
                setConfirmRepublishOpen(false);
                void startRepublish().then((res) => {
                  if (res.ok) {
                    void loadHistory();
                  }
                });
              }}
            >
              Start Republish
            </Button>
          </div>
        </div>
      </Modal>
    </EditorPage>
  );
}
