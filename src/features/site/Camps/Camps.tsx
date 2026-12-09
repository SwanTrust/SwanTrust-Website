import { useMemo, useState } from 'react';
import { ArrowRight, Clock, MapPin, Users } from 'lucide-react';
import {
  Button,
  Container,
  Heading,
  Icon,
  Reveal,
  Section,
  SmartImage,
  Tag,
  Text,
} from '@/components/ui';
import type { CampRecord, CampsSectionContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import { CampStoryModal } from './CampStoryModal';
import styles from './Camps.module.css';

export interface CampsProps {
  sectionContent: CampsSectionContent;
  camps: CampRecord[];
}

function sortCampsNewestFirst(camps: CampRecord[]): CampRecord[] {
  return [...camps].sort((a, b) => {
    if (a.isoDate && b.isoDate) return b.isoDate.localeCompare(a.isoDate);
    if (a.isoDate) return -1;
    if (b.isoDate) return 1;
    return 0;
  });
}

const STATUS_META: Record<
  CampRecord['status'],
  { label: string; tone: 'leaf' | 'sky' | 'neutral' }
> = {
  completed: { label: 'Completed', tone: 'leaf' },
  upcoming: { label: 'Scheduled', tone: 'sky' },
  tba: { label: 'Date pending', tone: 'neutral' },
};

export function Camps({ sectionContent, camps }: CampsProps) {
  const [selectedCamp, setSelectedCamp] = useState<CampRecord | null>(null);
  const sortedCamps = useMemo(
    () => sortCampsNewestFirst(camps.filter((camp) => camp.published)),
    [camps],
  );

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

        {sortedCamps.length === 0 ? (
          <Text size="sm" tone="muted">
            No medical camps are currently published. Check back soon for upcoming camp
            announcements.
          </Text>
        ) : (
          <div className={styles.timeline}>
            {sortedCamps.map((camp) => {
              const dateDisplay = camp.dateDisplay.trim() || sectionContent.tbaLabel;
              const beneficiaries =
                camp.beneficiariesCount !== null
                  ? camp.beneficiariesDisplay
                  : sectionContent.tbaLabel;
              const leadPhoto = camp.photos[0];

              return (
                <Reveal key={camp.id}>
                  <article className={styles.entry}>
                    <div className={styles.dateCol}>
                      <div className={styles.dateText}>{dateDisplay}</div>
                      <Tag tone={STATUS_META[camp.status].tone} size="sm">
                        {STATUS_META[camp.status].label}
                      </Tag>
                      <Text size="xs" tone="muted" measure={false}>
                        {camp.timeWindow}
                      </Text>
                    </div>

                    <div className={styles.detailCol}>
                      <span
                        className={cn(styles.timelineDot, !camp.isoDate && styles.timelineDotTba)}
                        aria-hidden="true"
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
                              onClick={() => setSelectedCamp(camp)}
                            >
                              {sectionContent.readStoryLabel}
                            </Button>
                          </div>
                        </div>

                        <div className={styles.thumbWrap}>
                          <SmartImage
                            src={leadPhoto?.src ?? ''}
                            alt={leadPhoto?.alt ?? `${camp.venue} medical camp`}
                            aspectRatio="4 / 3"
                            placeholderTitle={leadPhoto?.caption ?? camp.venue}
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>

      <CampStoryModal
        camp={selectedCamp}
        tbaLabel={sectionContent.tbaLabel}
        onClose={() => setSelectedCamp(null)}
      />
    </Section>
  );
}
