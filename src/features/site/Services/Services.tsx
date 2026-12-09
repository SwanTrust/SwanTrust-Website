import {
  BookOpen,
  CloudSnow,
  Droplets,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  Pill,
  ShieldPlus,
  Stethoscope,
  Sun,
  Users,
  Utensils,
  type LucideIcon,
} from 'lucide-react';
import {
  Container,
  Heading,
  Icon,
  Reveal,
  RevealGroup,
  RevealItem,
  Section,
  Tag,
  Text,
} from '@/components/ui';
import type { ServiceIconName, ServiceItem, ServicesSectionContent } from '@/content/schema';
import styles from './Services.module.css';

export interface ServicesProps {
  sectionContent: ServicesSectionContent;
  services: ServiceItem[];
}

const SERVICE_ICONS: Record<ServiceIconName, LucideIcon> = {
  stethoscope: Stethoscope,
  'book-open': BookOpen,
  'heart-handshake': HeartHandshake,
  sun: Sun,
  'cloud-snow': CloudSnow,
  'graduation-cap': GraduationCap,
  'heart-pulse': HeartPulse,
  pill: Pill,
  droplets: Droplets,
  'shield-plus': ShieldPlus,
  users: Users,
  utensils: Utensils,
};

export function Services({ sectionContent, services }: ServicesProps) {
  return (
    <Section
      id="services"
      surface="mist"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="services-heading"
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="services-heading">
            {sectionContent.heading}
          </Heading>
          <Text size="lg" tone="muted">
            {sectionContent.intro}
          </Text>
        </Reveal>

        {services.length === 0 ? (
          <Text size="sm" tone="muted">
            Trust services will be updated here soon.
          </Text>
        ) : (
          <RevealGroup className={styles.list}>
            {services.map((service) => {
              const IconComponent = SERVICE_ICONS[service.iconName];
              return (
                <RevealItem key={service.id} className={styles.item}>
                  <div className={styles.iconFrame} aria-hidden="true">
                    <Icon icon={IconComponent} size="md" />
                  </div>
                  <div className={styles.content}>
                    <Heading as="h3" size="lg" tone="navy">
                      {service.title}
                    </Heading>
                    <Text size="sm" tone="muted">
                      {service.summary}
                    </Text>
                    {service.featuredNote ? (
                      <div className={styles.noteWrap}>
                        <Tag tone="leaf" size="sm">
                          {service.featuredNote}
                        </Tag>
                      </div>
                    ) : null}
                  </div>
                </RevealItem>
              );
            })}
          </RevealGroup>
        )}
      </Container>
    </Section>
  );
}
