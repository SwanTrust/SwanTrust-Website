import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, Upload } from 'lucide-react';
import { Button, Field, Select, Tag, Text, TextArea, TextInput, useToast } from '@/components/ui';
import type { GalleryCategory, GalleryItem } from '@/content/schema';
import {
  ImagePipelineError,
  MEDIA_WARNING_RATIO,
  SOFT_MEDIA_BUDGET_BYTES,
  UPLOAD_FORMAT_HINT,
  getStorageUsageBreakdown,
  isQuotaExceededError,
  saveUploadedImage,
  toImageErrorMessage,
  type MediaStorageBreakdown,
} from '@/lib/imageDb';
import {
  duplicateArrayItem,
  makeStableId,
  moveArrayItem,
  removeArrayItemById,
  updateArrayItemById,
} from '@/lib/repeater';
import { isNonEmptyText } from '@/lib/validation';
import { useContentStore } from '@/store/contentStore';
import { EditorPage, EditorSection, ImageField, RepeaterList } from '../components';
import styles from './AdminPages.module.css';

export function AdminGalleryPage() {
  const gallerySection = useContentStore((s) => s.draft.gallerySection);
  const gallery = useContentStore((s) => s.draft.gallery);
  const updateDraft = useContentStore((s) => s.updateDraft);

  const [storage, setStorage] = useState<MediaStorageBreakdown>({
    count: 0,
    fullBytes: 0,
    thumbBytes: 0,
    totalBytes: 0,
    missingThumbsCount: 0,
  });
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(
    null,
  );
  const [bulkSummaryError, setBulkSummaryError] = useState<string | null>(null);
  const bulkInputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const refreshMediaBytes = useCallback(() => {
    void getStorageUsageBreakdown()
      .then(setStorage)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refreshMediaBytes();
  }, [refreshMediaBytes]);

  const setGallery = (next: GalleryItem[]) => {
    updateDraft((cur) => ({ ...cur, gallery: next }), 'gallery');
  };

  const handleBulkUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setBulkSummaryError(null);
    setUploadProgress({ done: 0, total: list.length });
    const created: GalleryItem[] = [];
    const skippedReasons: string[] = [];
    let tooLargeCount = 0;
    let invalidTypeCount = 0;

    for (let i = 0; i < list.length; i += 1) {
      const file = list[i];
      if (!file) continue;
      try {
        const { key } = await saveUploadedImage(file);
        const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        created.push({
          id: makeStableId('gal'),
          title: baseName || 'Field photograph',
          caption: '',
          category: 'camps',
          dateLabel: '2026',
          image: { src: key, alt: '' },
        });
      } catch (error) {
        if (isQuotaExceededError(error)) {
          const msg = toImageErrorMessage(error);
          setBulkSummaryError(msg);
          showToast({
            title: 'Storage full',
            description: msg,
            variant: 'error',
          });
          break;
        }
        if (error instanceof ImagePipelineError && error.code === 'too-large') {
          tooLargeCount += 1;
        } else if (error instanceof ImagePipelineError && error.code === 'invalid-type') {
          invalidTypeCount += 1;
        }
        skippedReasons.push(`${file.name}: ${toImageErrorMessage(error)}`);
      }
      setUploadProgress({ done: i + 1, total: list.length });
    }

    if (created.length > 0) {
      setGallery([...gallery, ...created]);
      refreshMediaBytes();
    }

    if (skippedReasons.length > 0) {
      const reasonTags: string[] = [];
      if (tooLargeCount > 0) reasonTags.push('too large');
      if (invalidTypeCount > 0) reasonTags.push('unsupported format');
      const tagNote = reasonTags.length > 0 ? ` (${reasonTags.join(', ')})` : '';
      const summaryLine = `${String(created.length)} uploaded, ${String(skippedReasons.length)} skipped${tagNote}`;
      setBulkSummaryError(`${summaryLine}. ${skippedReasons.join(' | ')}`);
      showToast({
        title: summaryLine,
        description: skippedReasons[0],
        variant: created.length > 0 ? 'warning' : 'error',
      });
    } else if (created.length > 0) {
      showToast({
        title: `${String(created.length)} uploaded`,
        description: 'Remember to add descriptive alt text for each uploaded image.',
        variant: 'success',
      });
    }

    setUploadProgress(null);
    if (bulkInputRef.current) bulkInputRef.current.value = '';
  };

  const missingAltCount = gallery.filter((item) => item.image.alt.trim().length === 0).length;
  const usageRatio = storage.totalBytes / SOFT_MEDIA_BUDGET_BYTES;
  const usagePct = Math.min(100, Math.round(usageRatio * 100));
  const nearLimit = usageRatio >= MEDIA_WARNING_RATIO;

  return (
    <EditorPage
      title="Photo Gallery"
      description={`${UPLOAD_FORMAT_HINT} Bulk upload field photos, edit captions and alt text, and reorder gallery tiles.`}
      actions={
        <>
          <input
            ref={bulkInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/*"
            multiple
            className={styles.hiddenInput}
            onChange={(e) => void handleBulkUpload(e.target.files)}
          />
          <Button
            size="sm"
            variant="primary"
            leftIcon={Upload}
            loading={uploadProgress !== null}
            disabled={uploadProgress !== null}
            onClick={() => bulkInputRef.current?.click()}
          >
            {uploadProgress
              ? `Compressing ${String(uploadProgress.done)} of ${String(uploadProgress.total)}...`
              : 'Bulk upload photos'}
          </Button>
        </>
      }
    >
      {bulkSummaryError ? (
        <div className={styles.alertBox} role="alert">
          <AlertTriangle size={18} />
          <div className={styles.row}>
            <span>{bulkSummaryError}</span>
            <Button
              size="sm"
              variant="quiet"
              onClick={() => {
                setBulkSummaryError(null);
                bulkInputRef.current?.click();
              }}
            >
              Try again
            </Button>
          </div>
        </div>
      ) : null}

      {missingAltCount > 0 ? (
        <div className={styles.alertBox} role="status">
          <AlertTriangle size={18} />
          <div>
            <strong>{missingAltCount} gallery photo(s) missing alt text.</strong> Descriptive alt
            text is required for screen readers and missing-image placeholders.
          </div>
        </div>
      ) : null}

      <EditorSection title="Browser Media Storage & Upload Progress">
        <div className={styles.stack}>
          <div className={styles.checkRow}>
            <Text size="sm" weight="semibold" measure={false}>
              Total used: {(storage.totalBytes / 1024).toFixed(1)} KB / 25 MB soft budget (Full:{' '}
              {(storage.fullBytes / 1024).toFixed(1)} KB, Thumbnails:{' '}
              {(storage.thumbBytes / 1024).toFixed(1)} KB)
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
                Storage is approaching the 25 MB soft limit. Remove unused images in Media Library
                or export a backup.
              </span>
            </div>
          ) : null}
          {uploadProgress ? (
            <Text size="xs" tone="muted" measure={false}>
              Compressing {uploadProgress.done} of {uploadProgress.total} image(s)...
            </Text>
          ) : null}
        </div>
      </EditorSection>

      <EditorSection title="Section Copy & Empty State">
        <div className={styles.gridTwo}>
          <Field label="Heading">
            <TextInput
              value={gallerySection.heading}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    gallerySection: { ...cur.gallerySection, heading: e.target.value },
                  }),
                  'gallery',
                )
              }
            />
          </Field>
          <Field label="Empty state title">
            <TextInput
              value={gallerySection.emptyTitle}
              onChange={(e) =>
                updateDraft(
                  (cur) => ({
                    ...cur,
                    gallerySection: { ...cur.gallerySection, emptyTitle: e.target.value },
                  }),
                  'gallery',
                )
              }
            />
          </Field>
        </div>
        <Field label="Introductory text">
          <TextArea
            rows={2}
            value={gallerySection.intro}
            onChange={(e) =>
              updateDraft(
                (cur) => ({
                  ...cur,
                  gallerySection: { ...cur.gallerySection, intro: e.target.value },
                }),
                'gallery',
              )
            }
          />
        </Field>
      </EditorSection>

      <EditorSection title={`Gallery Tiles (${String(gallery.length)})`}>
        <RepeaterList<GalleryItem>
          items={gallery}
          defaultCollapsed
          addLabel="Add gallery tile"
          emptyMessage="No gallery tiles yet. Use Bulk upload photos above or add a tile manually below."
          getItemTitle={(item) =>
            `${item.title || 'Untitled'}${item.image.alt.trim().length === 0 ? ' [Alt text missing]' : ''}`
          }
          onAdd={() =>
            setGallery([
              ...gallery,
              {
                id: makeStableId('gal'),
                title: 'New Gallery Photo',
                caption: 'Add a short caption.',
                category: 'camps',
                dateLabel: '2026',
                image: { src: '', alt: '' },
              },
            ])
          }
          onDelete={(id) => setGallery(removeArrayItemById(gallery, id))}
          onMove={(from, to) => setGallery(moveArrayItem(gallery, from, to))}
          onDuplicate={(item) => setGallery(duplicateArrayItem(gallery, item, 'gal'))}
          renderItem={(item) => {
            const altMissing = !isNonEmptyText(item.image.alt);
            return (
              <div className={styles.stack}>
                {altMissing ? (
                  <Tag tone="warning" size="sm" icon={AlertTriangle}>
                    Alt text is missing for this image
                  </Tag>
                ) : null}

                <div className={styles.gridTwo}>
                  <Field label="Title" required>
                    <TextInput
                      value={item.title}
                      onChange={(e) =>
                        setGallery(
                          updateArrayItemById(gallery, item.id, (row) => ({
                            ...row,
                            title: e.target.value,
                          })),
                        )
                      }
                    />
                  </Field>
                  <Field label="Category">
                    <Select
                      value={item.category}
                      onChange={(e) =>
                        setGallery(
                          updateArrayItemById(gallery, item.id, (row) => ({
                            ...row,
                            category: e.target.value as GalleryCategory,
                          })),
                        )
                      }
                      options={[
                        { value: 'camps', label: 'Medical Camps' },
                        { value: 'relief', label: 'Disaster Relief' },
                        { value: 'awareness', label: 'Awareness' },
                        { value: 'seasonal', label: 'Seasonal Support' },
                      ]}
                    />
                  </Field>
                  <Field label="Date / season label">
                    <TextInput
                      value={item.dateLabel}
                      onChange={(e) =>
                        setGallery(
                          updateArrayItemById(gallery, item.id, (row) => ({
                            ...row,
                            dateLabel: e.target.value,
                          })),
                        )
                      }
                    />
                  </Field>
                </div>

                <Field label="Caption">
                  <TextArea
                    rows={2}
                    value={item.caption}
                    onChange={(e) =>
                      setGallery(
                        updateArrayItemById(gallery, item.id, (row) => ({
                          ...row,
                          caption: e.target.value,
                        })),
                      )
                    }
                  />
                </Field>

                <ImageField
                  label="Gallery photograph"
                  value={item.image}
                  onChange={(image) => {
                    setGallery(updateArrayItemById(gallery, item.id, (row) => ({ ...row, image })));
                    refreshMediaBytes();
                  }}
                />
              </div>
            );
          }}
        />
      </EditorSection>
    </EditorPage>
  );
}
