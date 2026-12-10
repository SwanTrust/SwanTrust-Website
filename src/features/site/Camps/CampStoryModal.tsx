import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, ChevronLeft, ChevronRight, Clock, MapPin, Users } from 'lucide-react';
import { Divider, Heading, IconButton, Modal, SmartImage, Tag, Text } from '@/components/ui';
import type { CampRecord } from '@/content/schema';
import { cn } from '@/lib/cn';
import { MOTION_DISTANCE, useEditorialMotion } from '@/lib/motion';
import styles from './Camps.module.css';

interface CampStoryModalProps {
  camp: CampRecord | null;
  tbaLabel: string;
  stacked?: boolean;
  onClose: () => void;
}

export function CampStoryModal({ camp, tbaLabel, stacked = false, onClose }: CampStoryModalProps) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const { prefersReducedMotion, transition } = useEditorialMotion();

  useEffect(() => {
    setPhotoIndex(0);
  }, [camp?.id]);

  if (!camp) return null;

  const dateText = camp.dateDisplay.trim() || tbaLabel;
  const countText = camp.beneficiariesCount !== null ? camp.beneficiariesDisplay : tbaLabel;
  const photoCount = camp.photos.length;
  const safeIndex = photoCount > 0 ? ((photoIndex % photoCount) + photoCount) % photoCount : 0;
  const activePhoto = camp.photos[safeIndex];

  const handlePrevPhoto = () => {
    if (photoCount > 1) setPhotoIndex((prev) => (prev - 1 + photoCount) % photoCount);
  };

  const handleNextPhoto = () => {
    if (photoCount > 1) setPhotoIndex((prev) => (prev + 1) % photoCount);
  };

  return (
    <Modal
      open={Boolean(camp)}
      onClose={onClose}
      title={camp.title}
      description={`${camp.venue}, ${camp.location}`}
      size="lg"
      stacked={stacked}
    >
      <div className={styles.modalBody}>
        <div className={styles.modalMeta}>
          <Tag tone="navy" icon={Calendar}>
            {dateText}
          </Tag>
          <Tag tone="neutral" icon={Clock}>
            {camp.timeWindow}
          </Tag>
          <Tag tone={camp.beneficiariesCount !== null ? 'leaf' : 'warning'} icon={Users}>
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

        {activePhoto ? (
          <>
            <Divider />
            <div
              className={styles.modalGallery}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  handlePrevPhoto();
                } else if (event.key === 'ArrowRight') {
                  event.preventDefault();
                  handleNextPhoto();
                }
              }}
            >
              <div className={styles.modalStageHeader}>
                <Text size="xs" tone="muted" weight="medium" measure={false}>
                  Camp documentation
                  {photoCount > 1 ? ` (${String(safeIndex + 1)} of ${String(photoCount)})` : ''}
                </Text>
                {photoCount > 1 ? (
                  <div className={styles.modalStageControls}>
                    <IconButton
                      icon={ChevronLeft}
                      size="sm"
                      aria-label="Previous camp photo"
                      onClick={handlePrevPhoto}
                    />
                    <IconButton
                      icon={ChevronRight}
                      size="sm"
                      aria-label="Next camp photo"
                      onClick={handleNextPhoto}
                    />
                  </div>
                ) : null}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={`${camp.id}-${activePhoto.src}-${String(safeIndex)}`}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, x: MOTION_DISTANCE.subtle }
                  }
                  animate={{ opacity: 1, x: 0 }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, x: -MOTION_DISTANCE.subtle }
                  }
                  transition={transition()}
                >
                  <SmartImage
                    src={activePhoto.src}
                    alt={activePhoto.alt}
                    aspectRatio="16 / 10"
                    loading="eager"
                    placeholderTitle={activePhoto.caption ?? camp.title}
                  />
                  {activePhoto.caption ? (
                    <Text size="xs" tone="muted" className={styles.photoCaption}>
                      {activePhoto.caption}
                    </Text>
                  ) : null}
                </motion.div>
              </AnimatePresence>

              {photoCount > 1 ? (
                <div className={styles.modalThumbRow} role="group" aria-label="Camp photos">
                  {camp.photos.map((photo, idx) => (
                    <button
                      key={`${photo.src}-${String(idx)}`}
                      type="button"
                      aria-label={`View photo ${String(idx + 1)}: ${photo.caption ?? photo.alt}`}
                      aria-current={idx === safeIndex ? 'true' : undefined}
                      className={cn(
                        styles.modalThumbBtn,
                        idx === safeIndex && styles.modalThumbBtnActive,
                      )}
                      onClick={() => setPhotoIndex(idx)}
                    >
                      <SmartImage
                        src={photo.src}
                        alt=""
                        size="thumb"
                        aspectRatio="4 / 3"
                        className={styles.modalThumbImage}
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
