import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Trash2, Upload } from 'lucide-react';
import { Button, SmartImage, Text, useToast } from '@/components/ui';
import {
  deleteStoredImage,
  listStoredImages,
  saveUploadedImage,
  type StoredImageRecord,
} from '@/lib/imageDb';
import { EditorPage, EditorSection } from '../components';
import styles from './AdminPages.module.css';

export function AdminMediaPage() {
  const [images, setImages] = useState<StoredImageRecord[]>([]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  const refreshList = useCallback(() => {
    void listStoredImages()
      .then(setImages)
      .catch(() => setImages([]));
  }, []);

  useEffect(() => {
    refreshList();
  }, [refreshList]);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { record } = await saveUploadedImage(file);
      refreshList();
      showToast({
        title: 'Image compressed and stored',
        description: `${record.originalName} (${String(Math.round(record.bytes / 1024))} KB)`,
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Upload failed',
        description: 'Could not store the selected image in IndexedDB.',
        variant: 'error',
      });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <EditorPage
      title="Media Library"
      description="Images uploaded here are compressed client-side (up to 1600px) and stored in IndexedDB."
      actions={
        <>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className={styles.hiddenInput}
            onChange={(event) => void handleUpload(event.target.files?.[0])}
          />
          <Button
            size="sm"
            variant="primary"
            leftIcon={Upload}
            loading={uploading}
            onClick={() => inputRef.current?.click()}
          >
            Upload image
          </Button>
        </>
      }
    >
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
              return (
                <div key={item.id} className={styles.mediaCard}>
                  <SmartImage src={key} alt={item.originalName} aspectRatio="4 / 3" />
                  <Text size="xs" weight="semibold" measure={false}>
                    {item.originalName}
                  </Text>
                  <Text size="xs" tone="muted" measure={false}>
                    {item.width}x{item.height} | {Math.round(item.bytes / 1024)} KB |{' '}
                    {item.mimeType}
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
                      onClick={() => {
                        void deleteStoredImage(item.id).then(() => {
                          refreshList();
                          showToast({ title: 'Image removed from IndexedDB', variant: 'info' });
                        });
                      }}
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
    </EditorPage>
  );
}
