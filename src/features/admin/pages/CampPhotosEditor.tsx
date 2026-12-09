import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button, Field, IconButton, Text, TextInput } from '@/components/ui';
import type { ImageAsset } from '@/content/schema';
import { moveArrayItem } from '@/lib/repeater';
import { ImageField } from '../components';
import styles from './AdminPages.module.css';

interface CampPhotosEditorProps {
  photos: ImageAsset[];
  onChange: (next: ImageAsset[]) => void;
}

export function CampPhotosEditor({ photos, onChange }: CampPhotosEditorProps) {
  return (
    <div className={styles.stack}>
      <div className={styles.checkRow}>
        <Text as="span" size="sm" weight="semibold" measure={false}>
          Camp Photos ({photos.length})
        </Text>
        <Button
          size="sm"
          variant="secondary"
          leftIcon={Plus}
          onClick={() =>
            onChange([...photos, { src: '', alt: 'Medical camp photograph', caption: '' }])
          }
        >
          Add photo
        </Button>
      </div>

      {photos.map((photo, index) => (
        <div key={`${photo.src}-${String(index)}`} className={styles.statCard}>
          <div className={styles.checkRow}>
            <Text as="span" size="xs" weight="semibold" measure={false}>
              Photo {index + 1} {index === 0 ? '(Timeline thumbnail)' : ''}
            </Text>
            <div className={styles.row}>
              <IconButton
                icon={ArrowUp}
                size="sm"
                variant="quiet"
                aria-label="Move photo up"
                disabled={index === 0}
                onClick={() => onChange(moveArrayItem(photos, index, index - 1))}
              />
              <IconButton
                icon={ArrowDown}
                size="sm"
                variant="quiet"
                aria-label="Move photo down"
                disabled={index === photos.length - 1}
                onClick={() => onChange(moveArrayItem(photos, index, index + 1))}
              />
              <IconButton
                icon={Trash2}
                size="sm"
                variant="quiet"
                aria-label="Remove photo"
                onClick={() => onChange(photos.filter((_, i) => i !== index))}
              />
            </div>
          </div>

          <ImageField
            label={`Photo ${String(index + 1)}`}
            value={photo}
            onChange={(updated) =>
              onChange(photos.map((item, i) => (i === index ? updated : item)))
            }
          />

          <Field label="Caption">
            <TextInput
              value={photo.caption ?? ''}
              onChange={(e) =>
                onChange(
                  photos.map((item, i) =>
                    i === index ? { ...item, caption: e.target.value } : item,
                  ),
                )
              }
              placeholder="Optional caption shown in story modal"
            />
          </Field>
        </div>
      ))}
    </div>
  );
}
