import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { Divider, Heading, Modal, SmartImage, Tag, Text } from '@/components/ui';
import type { CampRecord } from '@/content/schema';
import { cn } from '@/lib/cn';
import styles from './Camps.module.css';

interface CampStoryModalProps {
  camp: CampRecord | null;
  tbaLabel: string;
  onClose: () => void;
}

export function CampStoryModal({ camp, tbaLabel, onClose }: CampStoryModalProps) {
  if (!camp) return null;

  const dateText = camp.dateDisplay.trim() || tbaLabel;
  const countText = camp.beneficiariesCount !== null ? camp.beneficiariesDisplay : tbaLabel;

  return (
    <Modal
      open={Boolean(camp)}
      onClose={onClose}
      title={camp.title}
      description={`${camp.venue}, ${camp.location}`}
      size="lg"
    >
      <div className={styles.modalBody}>
        <div className={styles.modalMeta}>
          <Tag tone="navy" icon={Calendar}>
            {dateText}
          </Tag>
          <Tag tone="neutral" icon={Clock}>
            {camp.timeWindow}
          </Tag>
          <Tag tone={camp.beneficiariesCount !== null ? 'leaf' : 'sky'} icon={Users}>
            {countText}
          </Tag>
          <Tag tone="neutral" icon={MapPin}>
            {camp.location}
          </Tag>
        </div>

        <Text>{camp.clinicalNotes}</Text>

        <div>
          <Heading as="h3" size="lg" tone="navy">
            Services provided
          </Heading>
          <div className={cn(styles.tagsRow, styles.modalTagsRow)}>
            {camp.servicesProvided.map((svc) => (
              <Tag key={svc} tone="neutral" size="sm">
                {svc}
              </Tag>
            ))}
          </div>
        </div>

        {camp.photos.length > 0 ? (
          <>
            <Divider />
            <div className={styles.modalPhotos}>
              {camp.photos.map((photo) => (
                <div key={photo.src}>
                  <SmartImage
                    src={photo.src}
                    alt={photo.alt}
                    aspectRatio="4 / 3"
                    placeholderTitle={photo.caption ?? camp.title}
                  />
                  {photo.caption ? (
                    <Text size="xs" tone="muted" className={styles.photoCaption}>
                      {photo.caption}
                    </Text>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
