import { CheckCircle2, Circle, ExternalLink, Loader2, UploadCloud, XCircle } from 'lucide-react';
import { Button, Field, Icon, Modal, Text, TextInput } from '@/components/ui';
import { getPublishingConfig } from '@/config/publishing';
import { cn } from '@/lib/cn';
import type { PublishStage } from '@/lib/publishingEngine';
import styles from './AdminShell.module.css';
import { usePublishing } from './publishingContextDef';

const ORDERED_STAGES: Array<{ id: Exclude<PublishStage, 'failed'>; label: string }> = [
  { id: 'preparing', label: 'Preparing' },
  { id: 'saving', label: 'Saving to GitHub' },
  { id: 'testing', label: 'Testing the build' },
  { id: 'making-live', label: 'Making it live' },
  { id: 'live', label: 'Live' },
];

export function PublishProgressModal() {
  const {
    isPublishing,
    publishModalOpen,
    publishProgress,
    publishNote,
    setPublishNote,
    closePublishModal,
    startPublish,
    clearPublishProgress,
  } = usePublishing();

  const activeHost = getPublishingConfig().host;
  const currentStage = publishProgress?.stage ?? null;
  const activeIdx =
    currentStage && currentStage !== 'failed'
      ? ORDERED_STAGES.findIndex((s) => s.id === currentStage)
      : -1;

  return (
    <Modal
      open={publishModalOpen}
      onClose={() => {
        if (!isPublishing) closePublishModal();
      }}
      title={
        currentStage === null
          ? 'Publish changes to live website'
          : currentStage === 'live'
            ? 'Published live'
            : currentStage === 'failed'
              ? 'Publish did not go live'
              : 'Publishing to live website'
      }
      description={
        currentStage === null
          ? `Every change is built and verified on ${activeHost === 'cloudflare' ? 'Cloudflare Workers' : 'Vercel'} before updating the live website.`
          : undefined
      }
      size="sm"
    >
      {currentStage === null ? (
        <div className={styles.gateForm}>
          <Field
            label="What changed? (optional)"
            hint="Saved in version history so you can identify this update later."
          >
            <TextInput
              autoFocus
              value={publishNote}
              onChange={(e) => setPublishNote(e.target.value)}
              placeholder="e.g. Added July medical camp photos"
            />
          </Field>

          <div className={styles.topActions}>
            <Button variant="secondary" onClick={closePublishModal}>
              Cancel
            </Button>
            <Button
              variant="primary"
              leftIcon={UploadCloud}
              onClick={() => void startPublish(publishNote)}
            >
              Start Publish
            </Button>
          </div>
        </div>
      ) : (
        <div className={styles.gateForm}>
          <div className={styles.progressStages} aria-live="polite">
            {ORDERED_STAGES.map((step, index) => {
              const isDone =
                currentStage === 'live' ? index <= activeIdx : index < activeIdx;
              const isCurrent = currentStage !== 'live' && index === activeIdx;
              const isFailedHere = currentStage === 'failed' && index === 0;

              return (
                <div
                  key={step.id}
                  className={cn(
                    styles.progressStep,
                    isDone && styles.progressStepDone,
                    isCurrent && styles.progressStepActive,
                    isFailedHere && styles.progressStepFailed,
                  )}
                >
                  {isDone ? (
                    <Icon icon={CheckCircle2} size="sm" />
                  ) : isCurrent ? (
                    <Loader2 size={16} />
                  ) : (
                    <Icon icon={Circle} size="xs" />
                  )}
                  <span>{step.label}</span>
                </div>
              );
            })}
          </div>

          {publishProgress ? (
            <div
              className={
                currentStage === 'failed' ? styles.gateError : styles.infoBanner
              }
              style={{ margin: 0 }}
              role={currentStage === 'failed' ? 'alert' : 'status'}
            >
              <div className={styles.bannerActions}>
                {currentStage === 'failed' ? <Icon icon={XCircle} size="sm" /> : null}
                <Text size="sm" measure={false}>
                  {publishProgress.message}
                </Text>
              </div>
              {publishProgress.imageProgress ? (
                <Text size="xs" tone="muted" measure={false}>
                  Images: {publishProgress.imageProgress.done} / {publishProgress.imageProgress.total}
                </Text>
              ) : null}
            </div>
          ) : null}

          <div className={styles.topActions}>
            {publishProgress?.logUrl ? (
              <Button
                as="a"
                href={publishProgress.logUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                variant="secondary"
                rightIcon={ExternalLink}
              >
                {activeHost === 'cloudflare'
                  ? 'View Cloudflare build log'
                  : 'View Vercel build log'}
              </Button>
            ) : null}

            {currentStage === 'live' && publishProgress?.liveSiteUrl ? (
              <Button
                as="a"
                href={publishProgress.liveSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                size="sm"
                variant="primary"
                rightIcon={ExternalLink}
              >
                View website
              </Button>
            ) : null}

            {!isPublishing ? (
              <Button
                size="sm"
                variant={currentStage === 'live' ? 'secondary' : 'primary'}
                onClick={() => {
                  clearPublishProgress();
                  closePublishModal();
                }}
              >
                Close
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  );
}
