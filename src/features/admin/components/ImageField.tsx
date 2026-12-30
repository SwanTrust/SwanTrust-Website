import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { Button, Field, SmartImage, Text, TextInput, useToast } from '@/components/ui';
import type { ImageAsset } from '@/content/schema';
import {
  UPLOAD_FORMAT_HINT,
  saveUploadedImage,
  toImageErrorMessage,
  type ProcessImageOptions,
} from '@/lib/imageDb';
import styles from './AdminBlocks.module.css';

export interface ImageFieldProps {
  label: string;
  value: ImageAsset;
  onChange: (next: ImageAsset) => void;
  sizeHint?: string;
  aspectRatio?: string;
  pipelineOptions?: ProcessImageOptions;
}

export function ImageField({
  label,
  value,
  onChange,
  sizeHint = UPLOAD_FORMAT_HINT,
  aspectRatio = '4 / 3',
  pipelineOptions,
}: ImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const { showToast } = useToast();

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const { key, record } = await saveUploadedImage(file, pipelineOptions);
      onChange({
        ...value,
        src: key,
      });
      const thumbKb =
        record.thumbBytes !== undefined
          ? `, thumb ${String(Math.round(record.thumbBytes / 1024))} KB`
          : '';
      showToast({
        title: 'Image saved to browser media library',
        description: `${String(record.width)}x${String(record.height)}px (${String(Math.round(record.bytes / 1024))} KB${thumbKb})`,
        variant: 'success',
      });
    } catch (error) {
      const msg = toImageErrorMessage(error);
      setUploadError(msg);
      showToast({
        title: 'Image upload failed',
        description: msg,
        variant: 'error',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className={styles.imageField}>
      <SmartImage src={value.src} alt={value.alt} size="thumb" aspectRatio={aspectRatio} />

      <div className={styles.imageControls}>
        <Text size="sm" weight="semibold" measure={false}>
          {label}
        </Text>
        <Text size="xs" tone="muted" measure={false}>
          {sizeHint}
        </Text>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/*"
          className={styles.hiddenInput}
          onChange={(event) => void handleFileChange(event.target.files?.[0])}
        />

        <div className={styles.row}>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={Upload}
            loading={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? 'Compressing image...' : value.src ? 'Replace image' : 'Upload image'}
          </Button>
          {value.src && !uploading ? (
            <Button
              size="sm"
              variant="quiet"
              leftIcon={Trash2}
              onClick={() => {
                setUploadError(null);
                onChange({ ...value, src: '' });
              }}
            >
              Remove
            </Button>
          ) : null}
        </div>

        {uploadError ? (
          <div role="alert" className={styles.row}>
            <Text size="xs" tone="muted" measure={false}>
              {uploadError}
            </Text>
            <Button
              size="sm"
              variant="quiet"
              onClick={() => {
                setUploadError(null);
                fileInputRef.current?.click();
              }}
            >
              Try again
            </Button>
          </div>
        ) : null}

        <Field label="Image path or key" hint="Public /images/... path, upl: file, or idb: key.">
          <TextInput
            value={value.src}
            onChange={(event) => onChange({ ...value, src: event.target.value })}
          />
        </Field>

        <Field label="Alt text" hint="Describes the image for screen readers and placeholders.">
          <TextInput
            value={value.alt}
            onChange={(event) => onChange({ ...value, alt: event.target.value })}
          />
        </Field>
      </div>
    </div>
  );
}
