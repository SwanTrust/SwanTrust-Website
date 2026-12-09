import { useMemo } from 'react';
import { Container, Heading, Reveal, Section, Text } from '@/components/ui';
import type { OutreachPartner, OutreachSectionContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import styles from './Outreach.module.css';

export interface OutreachProps {
  sectionContent: OutreachSectionContent;
  partners: OutreachPartner[];
}

function PartnerTierList({ items }: { items: OutreachPartner[] }) {
  return (
    <ul className={styles.partnerList}>
      {items.map((partner) => (
        <li key={partner.id} className={styles.partnerItem}>
          <div className={styles.partnerTop}>
            <Heading as="h4" size="lg" tone="navy">
              {partner.name}
            </Heading>
            <span className={styles.partnerLocation}>{partner.location}</span>
          </div>
          <Text size="sm" tone="muted" measure={false}>
            {partner.focus}
          </Text>
        </li>
      ))}
    </ul>
  );
}

export function Outreach({ sectionContent, partners }: OutreachProps) {
  const institutions = useMemo(
    () => partners.filter((item) => item.category === 'school' || item.category === 'college'),
    [partners],
  );
  const associations = useMemo(
    () => partners.filter((item) => item.category === 'association'),
    [partners],
  );

  return (
    <Section
      id="outreach"
      surface="surface"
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

        {institutions.length === 0 && associations.length === 0 ? (
          <Text size="sm" tone="muted">
            Outreach partner listings will appear here soon.
          </Text>
        ) : (
          <div className={styles.tiers}>
            {institutions.length > 0 ? (
              <Reveal>
                <div className={styles.tier}>
                  <div className={styles.tierHeading}>
                    <span className={styles.tierAccent} aria-hidden="true" />
                    <Heading as="h3" size="xl" tone="default" id="outreach-institutions">
                      {sectionContent.institutionsHeading}
                    </Heading>
                  </div>
                  <PartnerTierList items={institutions} />
                </div>
              </Reveal>
            ) : null}

            {associations.length > 0 ? (
              <Reveal delay={0.08}>
                <div className={styles.tier}>
                  <div className={styles.tierHeading}>
                    <span
                      className={cn(styles.tierAccent, styles.tierAccentLeaf)}
                      aria-hidden="true"
                    />
                    <Heading as="h3" size="xl" tone="default" id="outreach-associations">
                      {sectionContent.associationsHeading}
                    </Heading>
                  </div>
                  <PartnerTierList items={associations} />
                </div>
              </Reveal>
            ) : null}
          </div>
        )}
      </Container>
    </Section>
  );
}
