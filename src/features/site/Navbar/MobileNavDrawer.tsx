import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Button, Heading, IconButton } from '@/components/ui';
import type { NavItem, SectionId } from '@/content/schema';
import { cn } from '@/lib/cn';
import { EDITORIAL_EASE, MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import styles from './Navbar.module.css';

interface MobileNavDrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  items: NavItem[];
  activeId: SectionId | null;
  ctaLabel: string;
  ctaTarget: SectionId;
  onNavigate: (sectionId: SectionId) => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MobileNavDrawer({
  open,
  onClose,
  title,
  items,
  activeId,
  ctaLabel,
  ctaTarget,
  onNavigate,
}: MobileNavDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const skipFocusRestoreRef = useRef(false);
  const { prefersReducedMotion } = useEditorialMotion();

  useEffect(() => {
    if (!open) return;
    skipFocusRestoreRef.current = false;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const timer = window.setTimeout(() => {
      (panel?.querySelector<HTMLElement>(FOCUSABLE) ?? panel)?.focus();
    }, 10);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;
      const nodes = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (!skipFocusRestoreRef.current) {
        previousFocus?.focus();
      }
    };
  }, [onClose, open]);

  const handleItemNavigate = (sectionId: SectionId) => {
    skipFocusRestoreRef.current = true;
    document.body.style.overflow = '';
    onClose();
    window.requestAnimationFrame(() => onNavigate(sectionId));
  };

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className={styles.drawerBackdrop}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: prefersReducedMotion ? MOTION_DURATION.reducedFade : MOTION_DURATION.fast,
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.nav
            ref={panelRef}
            aria-label="Mobile navigation"
            role="dialog"
            aria-modal="true"
            tabIndex={-1}
            className={styles.drawerPanel}
            initial={prefersReducedMotion ? { x: 0, opacity: 0 } : { x: '100%' }}
            animate={{ x: 0, opacity: 1 }}
            exit={prefersReducedMotion ? { x: 0, opacity: 0 } : { x: '100%' }}
            transition={{
              duration: prefersReducedMotion ? MOTION_DURATION.reducedFade : MOTION_DURATION.base,
              ease: EDITORIAL_EASE,
            }}
          >
            <div className={styles.drawerHeader}>
              <Heading as="h2" size="lg" tone="navy">
                {title}
              </Heading>
              <IconButton
                icon={X}
                aria-label="Close navigation menu"
                variant="quiet"
                onClick={onClose}
              />
            </div>
            <ul className={styles.drawerList}>
              {items.map((item) => {
                const isActive = activeId === item.targetSectionId;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={cn(styles.drawerLink, isActive && styles.drawerLinkActive)}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={() => handleItemNavigate(item.targetSectionId)}
                    >
                      {item.label}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className={styles.drawerFooter}>
              <Button variant="primary" onClick={() => handleItemNavigate(ctaTarget)}>
                {ctaLabel}
              </Button>
            </div>
          </motion.nav>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
