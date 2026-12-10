import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  modalOverlayVariants,
  modalPanelVariants,
  reducedFadeOverlayVariants,
  useEditorialMotion,
} from '@/lib/motion';
import { Heading } from './Heading';
import { IconButton } from './IconButton';
import { Text } from './Text';
import styles from './Modal.module.css';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: ModalSize;
  closeOnBackdrop?: boolean;
  hideHeader?: boolean;
  stacked?: boolean;
  children: ReactNode;
}

const SIZE_CLASS: Record<ModalSize, string | undefined> = {
  sm: styles.panelSm,
  md: styles.panelMd,
  lg: styles.panelLg,
  xl: styles.panelXl,
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  closeOnBackdrop = true,
  hideHeader = false,
  stacked = false,
  children,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const { prefersReducedMotion } = useEditorialMotion();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const focusTimer = window.setTimeout(() => {
      if (panel && panel.contains(document.activeElement)) {
        return;
      }
      const firstFocusable = panel?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (firstFocusable ?? panel)?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [open]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className={cn(styles.overlay, stacked && styles.overlayStacked)}
          variants={prefersReducedMotion ? reducedFadeOverlayVariants : modalOverlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onClick={(event) => {
            if (closeOnBackdrop && event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            tabIndex={-1}
            variants={prefersReducedMotion ? reducedFadeOverlayVariants : modalPanelVariants}
            className={cn(styles.panel, SIZE_CLASS[size])}
          >
            {hideHeader ? (
              <Heading as="h2" id={titleId} className="sr-only">
                {title}
              </Heading>
            ) : (
              <div className={styles.header}>
                <div className={styles.headerText}>
                  <Heading as="h2" size="xl" id={titleId}>
                    {title}
                  </Heading>
                  {description ? (
                    <Text id={descriptionId} size="sm" tone="muted">
                      {description}
                    </Text>
                  ) : null}
                </div>
                <IconButton icon={X} aria-label="Close dialog" variant="quiet" onClick={onClose} />
              </div>
            )}
            <div className={styles.body}>{children}</div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
