import { ArrowDownRight, Heart } from 'lucide-react';
import {
  Button,
  Container,
  Heading,
  Icon,
  Reveal,
  RevealGroup,
  RevealItem,
  Section,
  Text,
} from '@/components/ui';
import type { GetInvolvedContent } from '@/content/schema';
import { useEditorialMotion } from '@/lib/motion';
import { scrollToSection } from '@/lib/scroll';
import { useEnquiryStore } from '@/store/enquiryStore';
import styles from './GetInvolved.module.css';

export interface GetInvolvedProps {
  getInvolved: GetInvolvedContent;
}

export function GetInvolved({ getInvolved }: GetInvolvedProps) {
  const setPrefill = useEnquiryStore((state) => state.setPrefill);
  const { prefersReducedMotion } = useEditorialMotion();

  const handleSelectWay = (message: string, title: string) => {
    setPrefill(message, title);
    scrollToSection('contact', prefersReducedMotion);
  };

  return (
    <Section
      id="getInvolved"
      surface="surface"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="get-involved-heading"
    >
      <Container>
        <Reveal className={styles.header}>
          <Heading as="h2" id="get-involved-heading">
            {getInvolved.heading}
          </Heading>
          <Text size="lg" tone="muted">
            {getInvolved.intro}
          </Text>
        </Reveal>

        {getInvolved.ways.length === 0 ? (
          <Text size="sm" tone="muted">
            Contact the trust directly below to volunteer or partner with us.
          </Text>
        ) : (
          <RevealGroup className={styles.rows}>
            {getInvolved.ways.map((way) => (
              <RevealItem key={way.id} className={styles.row}>
                <Heading as="h3" size="xl" tone="navy">
                  {way.title}
                </Heading>

                <Text size="sm" tone="muted">
                  {way.description}
                </Text>

                <div className={styles.actionCell}>
                  <Button
                    variant="secondary"
                    size="sm"
                    rightIcon={ArrowDownRight}
                    onClick={() => handleSelectWay(way.whatsappPrefill, way.title)}
                  >
                    {way.actionLabel}
                  </Button>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        )}

        <div className={styles.givingNote}>
          <Icon icon={Heart} size="sm" />
          <span>{getInvolved.onlineGivingNote}</span>
        </div>
      </Container>
    </Section>
  );
}
