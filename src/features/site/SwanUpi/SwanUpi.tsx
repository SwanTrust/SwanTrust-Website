import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Copy, Smartphone } from 'lucide-react';
import {
  Button,
  Container,
  Heading,
  Icon,
  Modal,
  Reveal,
  Section,
  SmartImage,
  Text,
  useToast,
} from '@/components/ui';
import type { SwanUpiContent } from '@/content/schema';
import { cn } from '@/lib/cn';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import { buildIosUpiAppLinks, detectUpiDevice } from '@/lib/upi';
import styles from './SwanUpi.module.css';

export interface SwanUpiProps {
  swanUpi: SwanUpiContent;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  const clipboard = typeof navigator !== 'undefined' ? (navigator.clipboard as Clipboard | undefined) : undefined;
  if (clipboard && typeof clipboard.writeText === 'function') {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let copied = false;
  try {
    // Fallback for environments where the async Clipboard API is unavailable or blocked.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return copied;
}

export function SwanUpi({ swanUpi }: SwanUpiProps) {
  const { showToast } = useToast();
  const { prefersReducedMotion } = useEditorialMotion();
  const [copied, setCopied] = useState(false);
  const [iosModalOpen, setIosModalOpen] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const device = useMemo(() => detectUpiDevice(), []);
  const iosApps = useMemo(
    () => buildIosUpiAppLinks(swanUpi.upiPaymentLink),
    [swanUpi.upiPaymentLink],
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyUpiId = async () => {
    const ok = await copyTextToClipboard(swanUpi.upiId);
    if (!ok) {
      showToast({
        title: 'Could not copy UPI ID',
        description: `Please copy ${swanUpi.upiId} manually.`,
        variant: 'error',
      });
      return;
    }

    setCopied(true);
    showToast({ title: 'UPI ID copied', variant: 'success' });
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleOpenUpiApp = () => {
    if (device === 'android') {
      window.location.href = swanUpi.upiPaymentLink;
      return;
    }
    if (device === 'ios') {
      setIosModalOpen(true);
    }
  };

  const qrAlt = swanUpi.qrImage.alt.trim() || 'UPI QR code to donate to SWAN Trust';

  return (
    <Section
      id="swanUpi"
      surface="paper"
      rhythm="spacious"
      borderBottom
      ariaLabelledBy="swan-upi-heading"
    >
      <Container>
        <div className={styles.wrapper}>
          <Reveal className={styles.header}>
            <Heading as="h2" id="swan-upi-heading" tone="navy">
              {swanUpi.heading}
            </Heading>
            <Text size="lg" tone="muted" measure={false} className={styles.description}>
              {swanUpi.description}
            </Text>
          </Reveal>

          <motion.div
            className={styles.qrCard}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: MOTION_DURATION.medium, ease: EDITORIAL_EASE }}
          >
            <span className={cn(styles.bracket, styles.bracketTl)} aria-hidden="true" />
            <span className={cn(styles.bracket, styles.bracketTr)} aria-hidden="true" />
            <span className={cn(styles.bracket, styles.bracketBl)} aria-hidden="true" />
            <span className={cn(styles.bracket, styles.bracketBr)} aria-hidden="true" />

            <div className={styles.qrFrame}>
              <SmartImage
                src={swanUpi.qrImage.src}
                alt={qrAlt}
                aspectRatio="1 / 1"
                objectFit="contain"
                loading="eager"
                className={styles.qrImageBox}
              />
            </div>
          </motion.div>

          <Reveal delay={0.08} className={styles.upiRow}>
            <div className={styles.upiPill}>
              <span className={styles.upiIdText}>{swanUpi.upiId}</span>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={copied ? Check : Copy}
              onClick={() => void handleCopyUpiId()}
              aria-label={`Copy UPI ID ${swanUpi.upiId}`}
            >
              {copied ? 'Copied \u2713' : 'Copy'}
            </Button>
          </Reveal>

          <Reveal delay={0.14} className={styles.actionArea}>
            {device === 'desktop' ? (
              <Text size="sm" tone="muted" measure={false} className={styles.hint}>
                Scan this QR with any UPI app on your phone.
              </Text>
            ) : (
              <>
                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={handleOpenUpiApp}
                  className={styles.openAppButton}
                >
                  <Icon icon={Smartphone} size="sm" aria-hidden="true" />
                  <span>{swanUpi.buttonLabel}</span>
                </Button>
                <Text size="sm" tone="muted" measure={false} className={styles.hint}>
                  If nothing opens, scan the QR or copy the UPI ID.
                </Text>
              </>
            )}
          </Reveal>
        </div>
      </Container>

      <Modal
        open={iosModalOpen}
        onClose={() => setIosModalOpen(false)}
        title="Choose your UPI app"
        size="sm"
      >
        <div className={styles.iosSheetBody}>
          <div className={styles.iosAppList}>
            {iosApps.map((app) => (
              <Button
                key={app.id}
                as="a"
                href={app.url}
                variant="secondary"
                size="lg"
                className={styles.iosAppButton}
                onClick={() => setIosModalOpen(false)}
              >
                {app.label}
              </Button>
            ))}
          </div>
          <Text size="sm" tone="muted" measure={false} className={styles.iosSheetNote}>
            App not installed? Scan the QR or copy the UPI ID.
          </Text>
        </div>
      </Modal>
    </Section>
  );
}
