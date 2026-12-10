import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Copy, RefreshCw, Trash2, Upload } from 'lucide-react';
import { Button, Modal, SmartImage, Tag, Text, useToast } from '@/components/ui';
import {
  MEDIA_WARNING_RATIO,
  SOFT_MEDIA_BUDGET_BYTES,
  UPLOAD_FORMAT_HINT,
  backfillMissingThumbnails,
  deleteStoredImage,
  listStoredImages,
  saveUploadedImage,
  summarizeStoredImages,
  toImageErrorMessage,
  type StoredImageRecord,
} from '@/lib/imageDb';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

export function AdminMediaPage() {
  const [images, setImages] = useState<StoredImageRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [backfillProgress, setBackfillProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [pendingDelete, setPendingDelete] = useState<StoredImageRecord | null>(null);
  const draft = useContentStore((s) => s.draft);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const referencedKeys = useMemo(() => {
    const keys = new Set<string>();
    if (draft.settings.logoImage.src) keys.add(draft.settings.logoImage.src);
    if (draft.seo.ogImage.src) keys.add(draft.seo.ogImage.src);
    draft.founders.forEach((f) => {
      if (f.image.src) keys.add(f.image.src);
    });
    draft.camps.forEach((c) => {
      c.photos.forEach((p) => {
        if (p.src) keys.add(p.src);
      });
    });
    draft.gallery.forEach((g) => {
      if (g.image.src) keys.add(g.image.src);
    });
    draft.moments.items.forEach((m) => {
      if (m.image.src) keys.add(m.image.src);
    });
    return keys;
  }, [draft]);

  const refreshList = useCallback(() => {
    void listStoredImages()
      .then(setImages)
      .catch(() => setImages([]));
  }, []);

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  const breakdown = useMemo(() => summarizeStoredImages(images), [images]);
  const usageRatio = breakdown.totalBytes / SOFT_MEDIA_BUDGET_BYTES;
  const usagePct = Math.min(100, Math.round(usageRatio * 100));
  const nearLimit = usageRatio >= MEDIA_WARNING_RATIO;

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const { record } = await saveUploadedImage(file);
      refreshList();
      const thumbKb =
        record.thumbBytes !== undefined
          ? `, thumb ${String(Math.round(record.thumbBytes / 1024))} KB`
          : '';
      showToast({
        title: 'Image compressed and stored',
        description: `${record.originalName} (${String(Math.round(record.bytes / 1024))} KB${thumbKb})`,
        variant: 'success',
      });
    } catch (error) {
      const msg = toImageErrorMessage(error);
      setUploadError(msg);
      showToast({
        title: 'Upload failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleBackfillThumbnails = async () => {
    setUploadError(null);
    const total = breakdown.missingThumbsCount;
    setBackfillProgress({ done: 0, total });
    try {
      const summary = await backfillMissingThumbnails((done, count) => {
        setBackfillProgress({ done, total: count });
      });
      refreshList();
      if (summary.totalMissing === 0) {
        showToast({
          title: 'All images already have thumbnails',
          variant: 'info',
        });
      } else {
        showToast({
          title: 'Thumbnails updated',
          description: `${String(summary.created)} thumbnail(s) created${
            summary.skipped.length > 0 ? `, ${String(summary.skipped.length)} skipped` : ''
          }.`,
          variant: summary.skipped.length > 0 ? 'warning' : 'success',
        });
      }
    } catch (error) {
      const msg = toImageErrorMessage(error);
      setUploadError(msg);
      showToast({ title: 'Thumbnail creation stopped', description: msg, variant: 'error' });
    } finally {
      setBackfillProgress(null);
    }
  };

  return (
    <EditorPage
      title="Media Library"
      description={`${UPLOAD_FORMAT_HINT} Both full (up to 1600px) and thumbnail (up to 600px) copies are stored in IndexedDB.`}
      actions={
        <div className={styles.row}>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            className={styles.hiddenInput}
            onChange={(event) => void handleUpload(event.target.files?.[0])}
          />
          <Button
            size="sm"
            variant="secondary"
            leftIcon={RefreshCw}
            loading={backfillProgress !== null}
            disabled={uploading || backfillProgress !== null}
            onClick={() => void handleBackfillThumbnails()}
          >
            {backfillProgress
              ? `Compressing ${String(backfillProgress.done)} of ${String(backfillProgress.total)}...`
              : 'Create missing thumbnails'}
          </Button>
          <Button
            size="sm"
            variant="primary"
            leftIcon={Upload}
            loading={uploading}
            disabled={uploading || backfillProgress !== null}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? 'Compressing image...' : 'Upload image'}
          </Button>
        </div>
      }
    >
      {uploadError ? (
        <div className={styles.alertBox} role="alert">
          <AlertTriangle size={18} />
          <div className={styles.row}>
            <span>{uploadError}</span>
            <Button
              size="sm"
              variant="quiet"
              onClick={() => {
                setUploadError(null);
                inputRef.current?.click();
              }}
            >
              Try again
            </Button>
          </div>
        </div>
      ) : null}

      <EditorSection title="Browser Media Storage">
        <div className={styles.stack}>
          <div className={styles.checkRow}>
            <Text size="sm" weight="semibold" measure={false}>
              Total used: {(breakdown.totalBytes / 1024).toFixed(1)} KB / 25 MB soft budget (Full:{' '}
              {(breakdown.fullBytes / 1024).toFixed(1)} KB, Thumbnails:{' '}
              {(breakdown.thumbBytes / 1024).toFixed(1)} KB)
            </Text>
            <Tag tone={nearLimit ? 'warning' : 'leaf'} size="sm">
              {usagePct}% used
            </Tag>
          </div>
          <div
            className={styles.meterTrack}
            role="progressbar"
            aria-valuenow={usagePct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className={styles.meterFill} style={{ width: `${String(usagePct)}%` }} />
          </div>
          {nearLimit ? (
            <div className={styles.alertBox} role="status">
              <AlertTriangle size={18} />
              <span>
                Browser image storage is nearing the 25 MB soft limit. Remove unused assets or
                export a backup before adding large batches.
              </span>
            </div>
          ) : null}
          {breakdown.missingThumbsCount > 0 ? (
            <Text size="xs" tone="muted" measure={false}>
              {String(breakdown.missingThumbsCount)} older asset(s) do not have a thumbnail yet and
              currently fall back to full size. Click Create missing thumbnails above to generate
              them.
            </Text>
          ) : null}
        </div>
      </EditorSection>

      <EditorSection
        title={`Uploaded Browser Assets (${String(images.length)})`}
        description="Copy an idb: key to reference it in any image field, or upload directly from section editors."
      >
        {images.length === 0 ? (
          <Text size="sm" tone="muted">
            No uploaded images in IndexedDB yet. Static files placed in public/images/ continue to
            load directly without uploading here.
          </Text>
        ) : (
          <div className={styles.mediaGrid}>
            {images.map((item) => {
              const key = `idb:${item.id}`;
              const inUse = referencedKeys.has(key);
              return (
                <div key={item.id} className={styles.mediaCard}>
                  <SmartImage src={key} alt={item.originalName} size="thumb" aspectRatio="4 / 3" />
                  <div className={styles.checkRow}>
                    <Text size="xs" weight="semibold" measure={false}>
                      {item.originalName}
                    </Text>
                    <Tag tone={inUse ? 'leaf' : 'neutral'} size="sm">
                      {inUse ? 'In draft' : 'Unused'}
                    </Tag>
                  </div>
                  <Text size="xs" tone="muted" measure={false}>
                    Full: {item.width}x{item.height} | {Math.round(item.bytes / 1024)} KB |{' '}
                    {item.mimeType}
                  </Text>
                  <Text size="xs" tone="muted" measure={false}>
                    {item.thumbWidth && item.thumbHeight && item.thumbBytes !== undefined
                      ? `Thumb: ${String(item.thumbWidth)}x${String(item.thumbHeight)} | ${String(Math.round(item.thumbBytes / 1024))} KB | ${item.thumbMimeType ?? item.mimeType}`
                      : 'Thumb: missing (using full fallback)'}
                  </Text>
                  <div className={styles.row}>
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={Copy}
                      onClick={() => {
                        void navigator.clipboard.writeText(key);
                        showToast({ title: 'Key copied', description: key, variant: 'info' });
                      }}
                    >
                      Copy key
                    </Button>
                    <Button
                      size="sm"
                      variant="quiet"
                      leftIcon={Trash2}
                      onClick={() => setPendingDelete(item)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </EditorSection>

      <Modal
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete uploaded image?"
        description={
          pendingDelete && referencedKeys.has(`idb:${pendingDelete.id}`)
            ? 'This asset is currently referenced in your draft. Removing it will revert that image slot to a placeholder.'
            : 'This permanently deletes the image and its thumbnail from browser IndexedDB storage.'
        }
        size="sm"
      >
        <div className={styles.row}>
          <Button variant="secondary" onClick={() => setPendingDelete(null)}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              if (!pendingDelete) return;
              const id = pendingDelete.id;
              setPendingDelete(null);
              void deleteStoredImage(id).then(() => {
                refreshList();
                showToast({ title: 'Image removed from IndexedDB', variant: 'info' });
              });
            }}
          >
            Delete asset
          </Button>
        </div>
      </Modal>
    </EditorPage>
  );
}
