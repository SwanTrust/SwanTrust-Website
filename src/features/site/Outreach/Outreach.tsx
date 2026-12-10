import { useMemo, type CSSProperties } from 'react';
import { Container, Heading, Reveal, Section, Tag, Text } from '@/components/ui';
import type { OutreachPartner, OutreachSectionContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import { OUTREACH_LOOP_SECONDS, useEditorialMotion } from '@/lib/motion';
import styles from './Outreach.module.css';

export interface OutreachProps {
  sectionContent: OutreachSectionContent;
  partners: OutreachPartner[];
}

function PartnerCard({
  partner,
  tierLabel,
  hiddenFromAssistiveTech = false,
}: {
  partner: OutreachPartner;
  tierLabel: string;
  hiddenFromAssistiveTech?: boolean;
}) {
  return (
    <article
      className={styles.partnerCard}
      tabIndex={hiddenFromAssistiveTech ? undefined : 0}
      aria-hidden={hiddenFromAssistiveTech || undefined}
    >
      <div className={styles.partnerCardHeader}>
        <Tag
          tone={partner.category === 'association' ? 'sky' : 'navy'}
          size="sm"
          className={styles.tierTag}
        >
          {tierLabel}
        </Tag>
        <span className={styles.partnerLocation}>{partner.location}</span>
      </div>
      <Heading as="h3" size="lg" tone="navy">
        {partner.name}
      </Heading>
      <Text size="sm" tone="muted" measure={false}>
        {partner.focus}
      </Text>
    </article>
  );
}

export function Outreach({ sectionContent, partners }: OutreachProps) {
  const { prefersReducedMotion } = useEditorialMotion();

  const orderedPartners = useMemo(() => {
    const schools = partners.filter((item) => item.category !== 'association');
    const groups = partners.filter((item) => item.category === 'association');
    return [...schools, ...groups];
  }, [partners]);

  const getTierLabel = (partner: OutreachPartner) =>
    partner.category === 'association'
      ? sectionContent.associationsHeading
      : sectionContent.institutionsHeading;

  return (
    <Section
      id="outreach"
      surface="mist"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="outreach-heading"
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="outreach-heading">
            {sectionContent.heading}
          </Heading>
          <Text size="lg" tone="muted">
            {sectionContent.intro}
          </Text>
        </Reveal>
      </Container>

      {orderedPartners.length === 0 ? (
        <Container>
          <Text size="sm" tone="muted">
            Outreach partner listings will appear here soon.
          </Text>
        </Container>
      ) : (
        <div className={styles.marqueeViewport} aria-label={sectionContent.heading}>
          <div
            className={cn(styles.marqueeTrack, prefersReducedMotion && styles.marqueeStatic)}
            style={{ '--marquee-duration': `${String(OUTREACH_LOOP_SECONDS)}s` } as CSSProperties}
          >
            <div className={styles.marqueeGroup}>
              {orderedPartners.map((partner) => (
                <PartnerCard key={partner.id} partner={partner} tierLabel={getTierLabel(partner)} />
              ))}
            </div>
            {!prefersReducedMotion ? (
              <div className={cn(styles.marqueeGroup, styles.marqueeDuplicate)} aria-hidden="true">
                {orderedPartners.map((partner) => (
                  <PartnerCard
                    key={`dup-${partner.id}`}
                    partner={partner}
                    tierLabel={getTierLabel(partner)}
                    hiddenFromAssistiveTech
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </Section>
  );
}
