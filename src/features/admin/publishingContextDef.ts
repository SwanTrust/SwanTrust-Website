import { createContext, useContext } from 'react';
import type { PublishProgressUpdate, PublishRunOutcome } from '@/lib/publishingEngine';

export interface PublishingContextValue {
  isPublishing: boolean;
  publishModalOpen: boolean;
  publishProgress: PublishProgressUpdate | null;
  publishNote: string;
  setPublishNote: (value: string) => void;
  openPublishModal: () => void;
  closePublishModal: () => void;
  startPublish: (note: string) => Promise<PublishRunOutcome>;
  startRepublish: () => Promise<PublishRunOutcome>;
  startRestore: (params: {
    targetSha: string;
    branchName: string;
    note: string;
  }) => Promise<PublishRunOutcome>;
  resumeIfPending: () => Promise<void>;
  refreshLiveContent: () => Promise<void>;
  checkingLive: boolean;
  liveSyncError: string | null;
  clearPublishProgress: () => void;
}

export const PublishingContext = createContext<PublishingContextValue | null>(null);

export function usePublishing(): PublishingContextValue {
  const ctx = useContext(PublishingContext);
  if (!ctx) {
    throw new Error('usePublishing must be used within PublishingProvider.');
  }
  return ctx;
}
