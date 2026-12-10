import { Container, Divider, Heading, Section, Tag, Text } from '@/components/ui';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import styles from './StyleguidePage.module.css';

const COLOR_TOKENS = [
  {
    name: '--color-midnight',
    role: 'Midnight dark section & primary CTA',
    token: 'var(--color-midnight)',
  },
  {
    name: '--color-navy',
    role: 'Logo navy secondary headings & links',
    token: 'var(--color-navy)',
  },
  {
    name: '--color-gold',
    role: 'Gold dark-section accent (8.7:1 on midnight)',
    token: 'var(--color-gold)',
  },
  {
    name: '--color-dark-gold',
    role: 'Dark gold light-section accent (4.6:1 on ivory)',
    token: 'var(--color-dark-gold)',
  },
  { name: '--color-paper', role: 'Ivory main canvas (#F7F3EA)', token: 'var(--color-paper)' },
  { name: '--color-mist', role: 'Linen alternate band (#EFE5CF)', token: 'var(--color-mist)' },
  { name: '--color-ink', role: 'Slate body copy (#3A4258)', token: 'var(--color-ink)' },
  { name: '--color-ink-muted', role: 'Derived secondary slate', token: 'var(--color-ink-muted)' },
  {
    name: '--color-dark-muted',
    role: 'Secondary grey-blue on midnight (#B9C0D0)',
    token: 'var(--color-dark-muted)',
  },
  {
    name: '--color-cta-bg',
    role: 'Primary button fill (preset driven)',
    token: 'var(--color-cta-bg)',
  },
  {
    name: '--color-cta-hover-bg',
    role: 'Primary button sweep hover fill',
    token: 'var(--color-cta-hover-bg)',
  },
  { name: '--color-line', role: 'Hairline divider line', token: 'var(--color-line)' },
];

const SPACING_TOKENS = [
  { name: '--space-1', px: '4px', token: 'var(--space-1)' },
  { name: '--space-2', px: '8px', token: 'var(--space-2)' },
  { name: '--space-3', px: '12px', token: 'var(--space-3)' },
  { name: '--space-4', px: '16px', token: 'var(--space-4)' },
  { name: '--space-6', px: '24px', token: 'var(--space-6)' },
  { name: '--space-8', px: '32px', token: 'var(--space-8)' },
  { name: '--space-12', px: '48px', token: 'var(--space-12)' },
  { name: '--space-16', px: '64px', token: 'var(--space-16)' },
];

const ELEVATION_TOKENS = [
  { name: '--shadow-xs', note: 'Buttons and form fields at rest', token: 'var(--shadow-xs)' },
  {
    name: '--shadow-sm',
    note: 'Subtle header / popover rest elevation',
    token: 'var(--shadow-sm)',
  },
  { name: '--shadow-md', note: 'Modal panels and toast notifications', token: 'var(--shadow-md)' },
];

export function StyleguideTokens() {
  const { prefersReducedMotion } = useEditorialMotion();

  return (
    <Section id="sg-tokens" surface="surface" rhythm="compact" borderBottom>
      <Container>
        <div className={styles.stackMd}>
          <div className={styles.stackSm}>
            <Heading as="h2">Design Tokens: Colour, Space, Radii & Elevation</Heading>
            <Text size="sm" tone="muted">
              Theme-editable CSS variables drive derived ink contrast ratios, hairlines, radii (4px
              / 12px), and a restrained 3-step shadow scale.
            </Text>
          </div>

          <div className={styles.swatchGrid}>
            {COLOR_TOKENS.map((item) => (
              <div key={item.name} className={styles.swatchCard}>
                <div className={styles.swatchFill} style={{ backgroundColor: item.token }} />
                <div className={styles.swatchMeta}>
                  <code className={styles.codeToken}>{item.name}</code>
                  <Text size="xs" tone="muted" measure={false}>
                    {item.role}
                  </Text>
                </div>
              </div>
            ))}
          </div>

          <Divider spacing="none" />

          <div className={styles.gridTwo}>
            <div className={styles.card}>
              <Heading as="h3" size="lg">
                Spacing Scale (4/8px)
              </Heading>
              <div className={styles.spaceList}>
                {SPACING_TOKENS.map((sp) => (
                  <div key={sp.name} className={styles.spaceRow}>
                    <code className={styles.codeToken}>{sp.name}</code>
                    <div className={styles.spaceBarTrack}>
                      <div className={styles.spaceBarFill} style={{ width: sp.token }} />
                    </div>
                    <Text size="xs" tone="muted" measure={false}>
                      {sp.px}
                    </Text>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles.card}>
              <Heading as="h3" size="lg">
                Radii & Elevation Scale
              </Heading>
              <div className={styles.row}>
                <div className={styles.radiusDemoSm}>
                  <code className={styles.codeToken}>--radius-sm (4px)</code>
                </div>
                <div className={styles.radiusDemoMd}>
                  <code className={styles.codeToken}>--radius-md (12px)</code>
                </div>
              </div>
              <Divider spacing="none" />
              <div className={styles.elevationList}>
                {ELEVATION_TOKENS.map((el) => (
                  <div
                    key={el.name}
                    className={styles.elevationTile}
                    style={{ boxShadow: el.token }}
                  >
                    <code className={styles.codeToken}>{el.name}</code>
                    <Text size="xs" tone="muted" measure={false}>
                      {el.note}
                    </Text>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className={styles.card}>
            <Heading as="h3" size="lg">
              Motion Tokens
            </Heading>
            <div className={styles.row}>
              <Tag tone="neutral">Ease: cubic-bezier({EDITORIAL_EASE.join(', ')})</Tag>
              <Tag tone="sky">Short: {String(MOTION_DURATION.short * 1000)}ms</Tag>
              <Tag tone="navy">Medium: {String(MOTION_DURATION.medium * 1000)}ms</Tag>
              <Tag tone="leaf">Long: {String(MOTION_DURATION.long * 1000)}ms</Tag>
              <Tag tone={prefersReducedMotion ? 'warning' : 'neutral'}>
                Reduced motion: {prefersReducedMotion ? 'Active' : 'Standard'}
              </Tag>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
