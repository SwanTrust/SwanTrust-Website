import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Container, Heading, Icon, Section, Text } from '@/components/ui';
import { useResolvedSiteContent } from '@/store/previewContext';
import styles from './NotFoundPage.module.css';

export function NotFoundPage() {
  const trustName = useResolvedSiteContent().settings.trustName;

  return (
    <main id="main-content">
      <Section surface="paper" rhythm="spacious">
        <Container width="narrow">
          <div className={styles.stack}>
            <Text size="sm" tone="leaf" weight="semibold" measure={false}>
              Page not found
            </Text>
            <Heading as="h1" size="2xl" tone="navy">
              We could not find that page
            </Heading>
            <Text tone="muted">
              The link you followed may be outdated or mistyped. Return to the {trustName} main page
              to view medical camps, community outreach, and contact details.
            </Text>
            <Link to="/" className={styles.backLink}>
              <Icon icon={ArrowLeft} size="sm" />
              <span>Return to home</span>
            </Link>
          </div>
        </Container>
      </Section>
    </main>
  );
}
