import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Container, Heading, Icon, Tag, Text } from '@/components/ui';
import { StyleguideForms } from './StyleguideForms';
import { StyleguideMediaAndMotion } from './StyleguideMediaAndMotion';
import styles from './StyleguidePage.module.css';
import { StyleguideTokens } from './StyleguideTokens';
import { StyleguideTypographyAndButtons } from './StyleguideTypographyAndButtons';

export function StyleguidePage() {
  return (
    <div>
      <header className={styles.header}>
        <Container>
          <div className={styles.headerRow}>
            <div className={styles.stackSm}>
              <div className={styles.row}>
                <Tag tone="navy">Dev-Only Route</Tag>
                <Tag tone="neutral">Design System & Primitives</Tag>
              </div>
              <Heading as="h1" size="2xl">
                SWAN Trust UI Styleguide
              </Heading>
              <Text size="sm" tone="muted">
                Visual and keyboard accessibility review for every design-system primitive.
              </Text>
            </div>
            <Link to="/" className={styles.row}>
              <Icon icon={ArrowLeft} size="sm" />
              <span>Back to site</span>
            </Link>
          </div>
        </Container>
      </header>

      <main>
        <StyleguideTokens />
        <StyleguideTypographyAndButtons />
        <StyleguideMediaAndMotion />
        <StyleguideForms />
      </main>
    </div>
  );
}

export default StyleguidePage;
