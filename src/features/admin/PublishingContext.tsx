import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { getPublishingConfig } from '@/config/publishing';
import { useToast } from '@/components/ui';
import { createGitHubClient } from '@/lib/githubApi';
import { toPlainEnglishGitHubError } from '@/lib/githubErrors';
import {
  fetchLiveContentFromGitHub,
  loadActivePublishState,
  republishLatestCode,
  restorePublishedVersion,
  resumePendingPublish,
  runPublishWorkflow,
  type PublishProgressUpdate,
  type PublishRunOutcome,
} from '@/lib/publishingEngine';
import { useContentStore } from '@/store/contentStore';
import { getUnlockedGitHubKey } from './auth/keyVault';
import { PublishingContext, type PublishingContextValue } from './publishingContextDef';

export function PublishingProvider({ children }: { children: ReactNode }) {
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishProgress, setPublishProgress] = useState<PublishProgressUpdate | null>(null);
  const [publishNote, setPublishNote] = useState('');
  const [checkingLive, setCheckingLive] = useState(false);
  const [liveSyncError, setLiveSyncError] = useState<string | null>(null);

  const runningRef = useRef(false);
  const { showToast } = useToast();
  const applyPublishedContent = useContentStore((s) => s.applyPublishedContent);
  const syncLiveFromGitHub = useContentStore((s) => s.syncLiveFromGitHub);

  const getClientAndConfig = useCallback(() => {
    const token = getUnlockedGitHubKey();
    if (!token) {
      throw new Error('Admin workspace is locked. Unlock with your PIN first.');
    }
    const config = getPublishingConfig();
    return { client: createGitHubClient(token, config), config };
  }, []);

  const refreshLiveContent = useCallback(async () => {
    const token = getUnlockedGitHubKey();
    if (!token) return;
    setCheckingLive(true);
    setLiveSyncError(null);
    try {
      const config = getPublishingConfig();
      const client = createGitHubClient(token, config);
      const { content, liveSha } = await fetchLiveContentFromGitHub(client, config);
      syncLiveFromGitHub(content, liveSha);
    } catch (error) {
      setLiveSyncError(toPlainEnglishGitHubError(error));
    } finally {
      setCheckingLive(false);
    }
  }, [syncLiveFromGitHub]);

  const openPublishModal = useCallback(() => {
    if (runningRef.current) {
      setPublishModalOpen(true);
      return;
    }
    setPublishProgress(null);
    setPublishModalOpen(true);
  }, []);

  const closePublishModal = useCallback(() => {
    if (runningRef.current) return;
    setPublishModalOpen(false);
  }, []);

  const clearPublishProgress = useCallback(() => {
    if (runningRef.current) return;
    setPublishProgress(null);
  }, []);

  const startPublish = useCallback(
    async (note: string): Promise<PublishRunOutcome> => {
      if (runningRef.current) {
        return { ok: false, errorMessage: 'A publish is already running.' };
      }
      runningRef.current = true;
      setIsPublishing(true);
      setPublishModalOpen(true);
      setPublishProgress({ stage: 'preparing', message: 'Starting publish...' });

      try {
        const { client, config } = getClientAndConfig();
        const draft = useContentStore.getState().draft;
        const outcome = await runPublishWorkflow({
          client,
          config,
          draft,
          note,
          onProgress: (update) => setPublishProgress(update),
        });
        if (outcome.ok && outcome.publishedContent) {
          applyPublishedContent(outcome.publishedContent);
          setPublishNote('');
          showToast({
            title: 'Website is now live',
            description: 'Changes were tested and promoted to the live branch.',
            variant: 'success',
          });
        } else if (!outcome.ok) {
          showToast({
            title: 'Publish did not go live',
            description: outcome.errorMessage ?? 'Your draft is safe.',
            variant: 'error',
          });
        }
        return outcome;
      } catch (err) {
        const message = toPlainEnglishGitHubError(err);
        setPublishProgress({ stage: 'failed', message });
        return { ok: false, errorMessage: message };
      } finally {
        runningRef.current = false;
        setIsPublishing(false);
      }
    },
    [applyPublishedContent, getClientAndConfig, showToast],
  );

  const startRepublish = useCallback(async (): Promise<PublishRunOutcome> => {
    if (runningRef.current) {
      return { ok: false, errorMessage: 'A publish is already running.' };
    }
    runningRef.current = true;
    setIsPublishing(true);
    setPublishModalOpen(true);
    setPublishProgress({ stage: 'preparing', message: 'Preparing latest code...' });

    try {
      const { client, config } = getClientAndConfig();
      const outcome = await republishLatestCode({
        client,
        config,
        onProgress: (update) => setPublishProgress(update),
      });
      if (outcome.ok && outcome.publishedContent) {
        applyPublishedContent(outcome.publishedContent);
      }
      if (outcome.ok) {
        showToast({
          title: outcome.alreadyUpToDate ? 'Already up to date' : 'Latest code is now live',
          variant: 'success',
        });
      }
      return outcome;
    } catch (err) {
      const message = toPlainEnglishGitHubError(err);
      setPublishProgress({ stage: 'failed', message });
      return { ok: false, errorMessage: message };
    } finally {
      runningRef.current = false;
      setIsPublishing(false);
    }
  }, [applyPublishedContent, getClientAndConfig, showToast]);

  const startRestore = useCallback(
    async (params: {
      targetSha: string;
      branchName: string;
      note: string;
    }): Promise<PublishRunOutcome> => {
      if (runningRef.current) {
        return { ok: false, errorMessage: 'A publish is already running.' };
      }
      runningRef.current = true;
      setIsPublishing(true);
      setPublishModalOpen(true);
      setPublishProgress({ stage: 'making-live', message: 'Restoring version...' });

      try {
        const { client, config } = getClientAndConfig();
        const outcome = await restorePublishedVersion({
          client,
          config,
          targetSha: params.targetSha,
          branchName: params.branchName,
          note: params.note,
          onProgress: (update) => setPublishProgress(update),
        });
        if (outcome.ok && outcome.publishedContent) {
          applyPublishedContent(outcome.publishedContent);
          showToast({
            title: 'Version restored and live',
            variant: 'success',
          });
        }
        return outcome;
      } catch (err) {
        const message = toPlainEnglishGitHubError(err);
        setPublishProgress({ stage: 'failed', message });
        return { ok: false, errorMessage: message };
      } finally {
        runningRef.current = false;
        setIsPublishing(false);
      }
    },
    [applyPublishedContent, getClientAndConfig, showToast],
  );

  const resumeIfPending = useCallback(async () => {
    const active = loadActivePublishState();
    if (!active || runningRef.current) return;
    const token = getUnlockedGitHubKey();
    if (!token) return;

    runningRef.current = true;
    setIsPublishing(true);
    setPublishModalOpen(true);
    setPublishProgress({
      stage: 'testing',
      message: `Resuming build check on ${getPublishingConfig().host === 'cloudflare' ? 'Cloudflare Workers' : 'Vercel'}...`,
      commitSha: active.commitSha,
      branchName: active.publishBranch,
    });

    try {
      const config = getPublishingConfig();
      const client = createGitHubClient(token, config);
      const outcome = await resumePendingPublish({
        client,
        config,
        active,
        onProgress: (update) => setPublishProgress(update),
      });
      if (outcome.ok && outcome.publishedContent) {
        applyPublishedContent(outcome.publishedContent);
        showToast({ title: 'Pending publish is now live', variant: 'success' });
      }
    } finally {
      runningRef.current = false;
      setIsPublishing(false);
    }
  }, [applyPublishedContent, showToast]);

  const value = useMemo<PublishingContextValue>(
    () => ({
      isPublishing,
      publishModalOpen,
      publishProgress,
      publishNote,
      setPublishNote,
      openPublishModal,
      closePublishModal,
      startPublish,
      startRepublish,
      startRestore,
      resumeIfPending,
      refreshLiveContent,
      checkingLive,
      liveSyncError,
      clearPublishProgress,
    }),
    [
      checkingLive,
      clearPublishProgress,
      closePublishModal,
      isPublishing,
      liveSyncError,
      openPublishModal,
      publishModalOpen,
      publishNote,
      publishProgress,
      refreshLiveContent,
      resumeIfPending,
      startPublish,
      startRepublish,
      startRestore,
    ],
  );

  return <PublishingContext.Provider value={value}>{children}</PublishingContext.Provider>;
}
