import { ArrowRight, Calendar, HeartHandshake, Mail, Phone, Stethoscope } from 'lucide-react';
import {
  Button,
  Container,
  Divider,
  Heading,
  Icon,
  IconButton,
  Section,
  Tag,
  Text,
} from '@/components/ui';
import styles from './StyleguidePage.module.css';

export function StyleguideTypographyAndButtons() {
  return (
    <>
      <Section id="sg-typography" surface="paper" rhythm="compact" borderBottom>
        <Container>
          <div className={styles.stackMd}>
            <Heading as="h2">Typography, Dividers, Tags and Icons</Heading>
            <div className={styles.stackSm}>
              <Heading as="h1">Display Heading (h1 Fraunces)</Heading>
              <Heading as="h2">Section Heading (h2 Fraunces)</Heading>
              <Heading as="h3">Subsection Heading (h3 Fraunces)</Heading>
              <Heading as="h4">Card Heading (h4 Fraunces)</Heading>
            </div>
            <div className={styles.stackSm}>
              <Text size="lg">Body large text measured under 66ch for calm readability.</Text>
              <Text>Base body text in Public Sans with balanced editorial line height.</Text>
              <Text size="sm" tone="muted">
                Muted small text for supporting metadata and clinical captions.
              </Text>
              <Text size="xs" tone="leaf" weight="semibold">
                Leaf ink caption text passing WCAG AA contrast on paper.
              </Text>
            </div>

            <Divider spacing="sm" />

            <div className={styles.verticalRow}>
              <Tag tone="neutral" icon={Calendar}>
                21 June 2026
              </Tag>
              <Divider orientation="vertical" />
              <Tag tone="navy" icon={Stethoscope}>
                General Medicine
              </Tag>
              <Tag tone="leaf" icon={HeartHandshake}>
                76 Beneficiaries
              </Tag>
              <Tag tone="sky">Outreach Partner</Tag>
              <Tag tone="warning">Sample Consent Pending</Tag>
            </div>

            <div className={styles.row}>
              <Icon icon={Stethoscope} size="xs" />
              <Icon icon={Stethoscope} size="sm" />
              <Icon icon={Stethoscope} size="md" />
              <Icon icon={Stethoscope} size="lg" />
              <Icon icon={Stethoscope} size="xl" />
            </div>
          </div>
        </Container>
      </Section>

      <Section id="sg-buttons" surface="mist" rhythm="compact" borderBottom>
        <Container>
          <div className={styles.stackMd}>
            <Heading as="h2">Buttons and IconButtons</Heading>
            <div className={styles.row}>
              <Button variant="primary">Primary</Button>
              <Button variant="secondary" leftIcon={Phone}>
                Secondary
              </Button>
              <Button variant="quiet" rightIcon={ArrowRight}>
                Quiet
              </Button>
              <Button variant="link" as="a" href="#sg-typography">
                Link Anchor
              </Button>
            </div>
            <div className={styles.row}>
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">Large</Button>
              <Button loading>Loading</Button>
              <Button disabled>Disabled</Button>
              <Button as="a" href="#sg-buttons" disabled variant="secondary">
                Disabled Anchor
              </Button>
            </div>
            <div className={styles.row}>
              <IconButton
                icon={Mail}
                aria-label="Primary mail action"
                variant="primary"
                size="sm"
              />
              <IconButton icon={Mail} aria-label="Secondary mail action" variant="secondary" />
              <IconButton icon={Mail} aria-label="Quiet mail action" variant="quiet" size="lg" />
              <IconButton icon={Mail} aria-label="Loading mail action" loading />
              <IconButton icon={Mail} aria-label="Disabled mail action" disabled />
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
