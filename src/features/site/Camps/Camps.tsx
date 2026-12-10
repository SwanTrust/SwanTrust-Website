import { useMemo, type RefObject } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, MapPin, Users } from 'lucide-react';
import {
  Button,
  Container,
  Heading,
  Icon,
  Reveal,
  RevealCurtain,
  Section,
  SmartImage,
  Tag,
  Text,
} from '@/components/ui';
import type { CampRecord, CampsSectionContent } from '@/content/schema';
import { getPublishedCampsNewestFirst, isUndatedCamp, normalizeHomeCampLimit } from '@/lib/camps';
import { cn } from '@/lib/cn';
import { EDITORIAL_EASE, MOTION_DURATION, REVEAL_VIEWPORT, useEditorialMotion } from '@/lib/motion';
import styles from './Camps.module.css';

export interface CampsProps {
  sectionContent: CampsSectionContent;
  camps: CampRecord[];
  viewAllButtonRef?: RefObject<HTMLButtonElement>;
  onSelectCamp: (camp: CampRecord) => void;
  onOpenAllCamps: () => void;
}

const STATUS_META: Record<
  CampRecord['status'],
  { label: string; tone: 'leaf' | 'navy' | 'warning' }
> = {
  completed: { label: 'Completed', tone: 'leaf' },
  upcoming: { label: 'Scheduled', tone: 'navy' },
  tba: { label: 'Date pending', tone: 'warning' },
};

export function Camps({
  sectionContent,
  camps,
  viewAllButtonRef,
  onSelectCamp,
  onOpenAllCamps,
}: CampsProps) {
  const { prefersReducedMotion } = useEditorialMotion();
  const sortedCamps = useMemo(() => getPublishedCampsNewestFirst(camps), [camps]);
  const homeLimit = normalizeHomeCampLimit(sectionContent.homeLimit);
  const homeCamps = useMemo(() => sortedCamps.slice(0, homeLimit), [homeLimit, sortedCamps]);
  const showViewAllButton = sortedCamps.length > homeLimit;
  const viewAllBaseLabel = sectionContent.viewAllLabel.trim() || 'View all camps';

  return (
    <Section
      id="camps"
      surface="paper"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="camps-heading"
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="camps-heading">
            {sectionContent.heading}
          </Heading>
          <Text size="lg" tone="muted">
            {sectionContent.intro}
          </Text>
        </Reveal>

        {homeCamps.length === 0 ? (
          <Text size="sm" tone="muted">
            No medical camps are currently published. Check back soon for upcoming camp
            announcements.
          </Text>
        ) : (
          <div className={styles.timeline}>
            {homeCamps.map((camp, index) => {
              const dateDisplay = camp.dateDisplay.trim() || sectionContent.tbaLabel;
              const beneficiaries =
                camp.beneficiariesCount !== null
                  ? camp.beneficiariesDisplay
                  : sectionContent.tbaLabel;
              const leadPhoto = camp.photos[0];
              const undated = isUndatedCamp(camp);

              return (
                <Reveal key={camp.id}>
                  <article className={styles.entry}>
                    <div className={styles.dateCol}>
                      <div className={cn(styles.dateText, undated && styles.dateTextTba)}>
                        {dateDisplay}
                      </div>
                      <Tag tone={STATUS_META[camp.status].tone} size="sm">
                        {STATUS_META[camp.status].label}
                      </Tag>
                      <Text size="xs" tone="muted" measure={false}>
                        {camp.timeWindow}
                      </Text>
                    </div>

                    <div className={styles.detailCol}>
                      <motion.span
                        aria-hidden="true"
                        className={styles.timelineSpine}
                        initial={prefersReducedMotion ? { scaleY: 1, opacity: 0 } : { scaleY: 0 }}
                        whileInView={{ scaleY: 1, opacity: 1 }}
                        viewport={REVEAL_VIEWPORT}
                        transition={{
                          duration: prefersReducedMotion
                            ? MOTION_DURATION.reducedFade
                            : MOTION_DURATION.timeline,
                          delay: prefersReducedMotion ? 0 : index * 0.14,
                          ease: EDITORIAL_EASE,
                        }}
                      />
                      <motion.span
                        className={cn(styles.timelineDot, undated && styles.timelineDotTba)}
                        aria-hidden="true"
                        initial={
                          prefersReducedMotion
                            ? { scale: 1, opacity: 0 }
                            : { scale: 0.3, opacity: 0 }
                        }
                        whileInView={{ scale: 1, opacity: 1 }}
                        viewport={REVEAL_VIEWPORT}
                        transition={{
                          duration: prefersReducedMotion
                            ? MOTION_DURATION.reducedFade
                            : MOTION_DURATION.short,
                          delay: prefersReducedMotion ? 0 : index * 0.14 + 0.16,
                          ease: EDITORIAL_EASE,
                        }}
                      />
                      <div className={styles.detailCard}>
                        <div className={styles.detailBody}>
                          <Heading as="h3" size="xl" tone="navy">
                            {camp.venue}
                          </Heading>

                          <div className={styles.metaLine}>
                            <span className={styles.metaItem}>
                              <Icon icon={MapPin} size="xs" />
                              <span>{camp.location}</span>
                            </span>
                            <span className={styles.metaItem}>
                              <Icon icon={Clock} size="xs" />
                              <span>{camp.timeWindow}</span>
                            </span>
                            <span className={styles.metaItem}>
                              <Icon icon={Users} size="xs" />
                              <span>{beneficiaries}</span>
                            </span>
                          </div>

                          <Text size="sm" tone="muted">
                            {camp.clinicalNotes}
                          </Text>

                          <div className={styles.tagsRow}>
                            {camp.servicesProvided.map((svc) => (
                              <Tag key={svc} tone="neutral" size="sm">
                                {svc}
                              </Tag>
                            ))}
                          </div>

                          <div className={styles.actionRow}>
                            <Button
                              variant="secondary"
                              size="sm"
                              rightIcon={ArrowRight}
                              onClick={() => onSelectCamp(camp)}
                            >
                              {sectionContent.readStoryLabel}
                            </Button>
                          </div>
                        </div>

                        <div className={styles.thumbWrap}>
                          <RevealCurtain>
                            <SmartImage
                              src={leadPhoto?.src ?? ''}
                              alt={leadPhoto?.alt ?? `${camp.venue} medical camp`}
                              size="thumb"
                              aspectRatio="4 / 3"
                              placeholderTitle={leadPhoto?.caption ?? camp.venue}
                            />
                          </RevealCurtain>
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}

        {showViewAllButton ? (
          <Reveal className={styles.viewAllRow}>
            <Button
              buttonRef={viewAllButtonRef}
              variant="secondary"
              size="md"
              rightIcon={ArrowRight}
              onClick={onOpenAllCamps}
            >
              {`${viewAllBaseLabel} (${String(sortedCamps.length)})`}
            </Button>
          </Reveal>
        ) : null}
      </Container>
    </Section>
  );
}
