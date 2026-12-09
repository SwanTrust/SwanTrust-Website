import { useRef, useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { Button, Field, SmartImage, Text, TextInput, useToast } from '@/components/ui';
import type { ImageAsset } from '@/content/schema';
import { saveUploadedImage } from '@/lib/imageDb';
import styles from './AdminBlocks.module.css';

export interface ImageFieldProps {
  label: string;
  value: ImageAsset;
  onChange: (next: ImageAsset) => void;
  sizeHint?: string;
  aspectRatio?: string;
}

export function ImageField({
  label,
  value,
  onChange,
  sizeHint = 'Recommended: JPEG/WebP, automatically compressed up to 1600px.',
  aspectRatio = '4 / 3',
}: ImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { showToast } = useToast();

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const { key, record } = await saveUploadedImage(file);
      onChange({
        ...value,
        src: key,
      });
      showToast({
        title: 'Image saved to browser media library',
        description: `${String(record.width)}x${String(record.height)}px (${String(Math.round(record.bytes / 1024))} KB)`,
        variant: 'success',
      });
    } catch {
      showToast({
        title: 'Image upload failed',
        description: 'Could not process the selected image file.',
        variant: 'error',
      });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className={styles.imageField}>
      <SmartImage src={value.src} alt={value.alt} aspectRatio={aspectRatio} />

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
          accept="image/*"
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
            {value.src ? 'Replace image' : 'Upload image'}
          </Button>
          {value.src ? (
            <Button
              size="sm"
              variant="quiet"
              leftIcon={Trash2}
              onClick={() => onChange({ ...value, src: '' })}
            >
              Remove
            </Button>
          ) : null}
        </div>

        <Field label="Image path or key" hint="Public /images/... path or idb: key.">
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
