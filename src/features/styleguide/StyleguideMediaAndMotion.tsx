import { useState } from 'react';
import { motion } from 'framer-motion';
import { Expand, Info } from 'lucide-react';
import { useEditorialMotion } from '@/lib/motion';
import {
  Button,
  Carousel,
  Container,
  CountUp,
  Heading,
  Lightbox,
  Modal,
  Reveal,
  RevealGroup,
  RevealItem,
  Section,
  Skeleton,
  SmartImage,
  Text,
  Tooltip,
  useToast,
} from '@/components/ui';
import styles from './StyleguidePage.module.css';

const LIGHTBOX_ITEMS = [
  {
    id: 'lb-1',
    src: '/images/Trust Logo.jpeg',
    alt: 'SWAN Trust official emblem',
    title: 'Trust Emblem',
    caption: 'Loaded from /images/Trust Logo.jpeg',
  },
  {
    id: 'lb-2',
    src: '/images/camps/thadigadapa-2026-06.jpg',
    alt: 'Thadigadapa medical camp placeholder',
    title: 'Thadigadapa Camp',
    caption: 'Graceful placeholder when image file is not yet added',
  },
];

export function StyleguideMediaAndMotion() {
  const [modalOpen, setModalOpen] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const { showToast } = useToast();
  const { interactiveProps } = useEditorialMotion();

  return (
    <>
      <Section id="sg-media" surface="surface" rhythm="compact" borderBottom>
        <Container>
          <div className={styles.stackMd}>
            <Heading as="h2">SmartImage, Skeleton, Reveal and CountUp</Heading>
            <div className={styles.gridThree}>
              <div className={styles.card}>
                <SmartImage
                  src="/images/Trust Logo.jpeg"
                  alt="SWAN Trust logo"
                  aspectRatio="4 / 3"
                  objectFit="contain"
                />
                <Text size="xs" tone="muted">
                  Existing asset (/images/Trust Logo.jpeg)
                </Text>
              </div>
              <div className={styles.card}>
                <SmartImage
                  src="/images/camps/thadigadapa-2026-06.jpg"
                  alt="Pending Thadigadapa camp photograph"
                  aspectRatio="4 / 3"
                  placeholderTitle="Missing file placeholder"
                />
                <Text size="xs" tone="muted">
                  Missing static file fallback
                </Text>
              </div>
              <div className={styles.card}>
                <SmartImage
                  src="idb:sample-upload-key"
                  alt="IndexedDB media stub"
                  aspectRatio="4 / 3"
                  placeholderTitle="idb: key stub (Stage 6)"
                />
                <Text size="xs" tone="muted">
                  idb: key resolution stub
                </Text>
              </div>
            </div>

            <div className={styles.gridThree}>
              <div className={styles.card}>
                <Skeleton variant="heading" />
                <Skeleton variant="text" />
                <Skeleton variant="text" width="70%" />
              </div>
              <Reveal className={styles.card}>
                <Text size="xs" tone="leaf" weight="semibold">
                  Reveal + CountUp
                </Text>
                <CountUp value={147} suffix="+" className={styles.countValue} />
                <Text size="sm" tone="muted">
                  Beneficiaries served across two camps
                </Text>
              </Reveal>
              <RevealGroup className={styles.card}>
                <RevealItem>
                  <Text size="sm" weight="medium">
                    Staggered Item 1
                  </Text>
                </RevealItem>
                <RevealItem>
                  <Text size="sm" weight="medium">
                    Staggered Item 2
                  </Text>
                </RevealItem>
                <motion.div className={styles.interactiveDemo} tabIndex={0} {...interactiveProps}>
                  <Text size="xs" weight="semibold" tone="navy" measure={false}>
                    Shared Hover / Press Preset
                  </Text>
                </motion.div>
              </RevealGroup>
            </div>
            <div className={styles.gridThree}>
              <div className={styles.card}>
                <Skeleton variant="block" height="96px" />
                <Text size="xs" tone="muted" measure={false}>
                  Block Skeleton (image placeholder state)
                </Text>
              </div>
              <div className={styles.card}>
                <Skeleton variant="circle" />
                <Text size="xs" tone="muted" measure={false}>
                  Circle Skeleton (avatar loading state)
                </Text>
              </div>
            </div>
          </div>
        </Container>
      </Section>

      <Section id="sg-overlays" surface="paper" rhythm="compact" borderBottom>
        <Container>
          <div className={styles.stackMd}>
            <Heading as="h2">Carousel, Modal, Lightbox, Tooltip and Toast</Heading>

            <Carousel
              ariaLabel="Styleguide sample carousel"
              autoPlayIntervalMs={6000}
              slides={[
                {
                  id: 's1',
                  label: 'Thadigadapa',
                  content: (
                    <div className={styles.slideCard}>
                      <Heading as="h3">Kodhanda Ramalayam, Thadigadapa</Heading>
                      <Text size="sm" tone="muted">
                        21 June 2026 | 76 beneficiaries served with consultations and medicines.
                      </Text>
                    </div>
                  ),
                },
                {
                  id: 's2',
                  label: 'Manthena',
                  content: (
                    <div className={styles.slideCard}>
                      <Heading as="h3">Zilla Parishad Primary School, Manthena</Heading>
                      <Text size="sm" tone="muted">
                        5 July 2026 | 71 beneficiaries with ECG and bone density checks.
                      </Text>
                    </div>
                  ),
                },
              ]}
            />

            <div className={styles.row}>
              <Button onClick={() => setModalOpen(true)}>Open Modal</Button>
              <Button
                variant="secondary"
                leftIcon={Expand}
                onClick={() => {
                  setLightboxIndex(0);
                  setLightboxOpen(true);
                }}
              >
                Open Lightbox
              </Button>
              <Tooltip content="Focus and hover accessible tooltip">
                <Button variant="quiet" leftIcon={Info}>
                  Hover or Focus Tooltip
                </Button>
              </Tooltip>
              <Button
                variant="secondary"
                onClick={() =>
                  showToast({
                    title: 'Settings saved',
                    description: 'WhatsApp enquiry number updated locally.',
                    variant: 'success',
                  })
                }
              >
                Trigger Success Toast
              </Button>
              <Button
                variant="quiet"
                onClick={() =>
                  showToast({
                    title: 'Consent notice',
                    description: 'Manthena testimonial is marked as a sample.',
                    variant: 'warning',
                  })
                }
              >
                Trigger Warning Toast
              </Button>
            </div>
          </div>
        </Container>
      </Section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Sample Accessible Dialog"
        description="Focus is trapped inside while open and returns to the trigger button on close."
      >
        <Text size="sm">
          Press Escape or click Close to dismiss and verify scroll-lock restoration.
        </Text>
        <div className={styles.row}>
          <Button onClick={() => setModalOpen(false)}>Close Dialog</Button>
        </div>
      </Modal>

      <Lightbox
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        items={LIGHTBOX_ITEMS}
        activeIndex={lightboxIndex}
        onIndexChange={setLightboxIndex}
      />
    </>
  );
}
