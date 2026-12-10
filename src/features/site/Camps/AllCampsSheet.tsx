import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type RefObject,
  type TouchEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, animate, motion, useMotionValue } from 'framer-motion';
import { ArrowRight, Clock, MapPin, Search, Users, X } from 'lucide-react';
import { Button, Heading, Icon, SmartImage, Tag, Text } from '@/components/ui';
import type { CampRecord } from '@/content/schema';
import { buildCampFilterChips, filterPublishedCamps, isUndatedCamp } from '@/lib/camps';
import { cn } from '@/lib/cn';
import {
  EDITORIAL_EASE,
  MOTION_DURATION,
  SHEET_STACK_MOTION,
  useEditorialMotion,
} from '@/lib/motion';
import styles from './AllCampsSheet.module.css';

export interface AllCampsSheetProps {
  open: boolean;
  camps: CampRecord[];
  tbaLabel: string;
  readStoryLabel: string;
  suspended?: boolean;
  returnFocusRef?: RefObject<HTMLButtonElement>;
  onSelectCamp: (camp: CampRecord) => void;
  onClose: () => void;
  onExitComplete?: () => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const STATUS_META: Record<
  CampRecord['status'],
  { label: string; tone: 'leaf' | 'navy' | 'warning' }
> = {
  completed: { label: 'Completed', tone: 'leaf' },
  upcoming: { label: 'Scheduled', tone: 'navy' },
  tba: { label: 'Date pending', tone: 'warning' },
};

export function AllCampsSheet({
  open,
  camps,
  tbaLabel,
  readStoryLabel,
  suspended = false,
  returnFocusRef,
  onSelectCamp,
  onClose,
  onExitComplete,
}: AllCampsSheetProps) {
  const headingId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStartYRef = useRef<number | null>(null);
  const touchLastYRef = useRef<number | null>(null);
  const touchStartTimeRef = useRef(0);
  const startedInHeaderRef = useRef(false);
  const canSwipeRef = useRef(false);

  const [selectedFilter, setSelectedFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { prefersReducedMotion } = useEditorialMotion();
  const dragY = useMotionValue(0);

  const chips = useMemo(() => buildCampFilterChips(camps, tbaLabel), [camps, tbaLabel]);

  const activeFilter = useMemo(
    () => (chips.some((chip) => chip.value === selectedFilter) ? selectedFilter : 'all'),
    [chips, selectedFilter],
  );

  const filteredCamps = useMemo(
    () => filterPublishedCamps(camps, activeFilter, searchQuery),
    [activeFilter, camps, searchQuery],
  );

  useEffect(() => {
    if (!open) {
      dragY.set(0);
      return;
    }
    setSelectedFilter('all');
    setSearchQuery('');
    const focusTarget = returnFocusRef?.current ?? (document.activeElement as HTMLElement | null);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 20);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      focusTarget?.focus();
    };
  }, [dragY, open, returnFocusRef]);

  useEffect(() => {
    if (!open || suspended) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !sheetRef.current) return;
      const focusables = Array.from(
        sheetRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      );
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
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, open, suspended]);

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    if (suspended || prefersReducedMotion || event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!touch) return;
    const targetEl = event.target as HTMLElement | null;
    const headerClass = styles.header ?? '';
    const inHeader = Boolean(headerClass && targetEl?.closest(`.${headerClass}`));
    const atTopOfBody = (bodyRef.current?.scrollTop ?? 0) <= 0;

    if (!inHeader && !atTopOfBody) {
      canSwipeRef.current = false;
      return;
    }

    startedInHeaderRef.current = inHeader;
    canSwipeRef.current = true;
    touchStartYRef.current = touch.clientY;
    touchLastYRef.current = touch.clientY;
    touchStartTimeRef.current = Date.now();
  };

  const handleTouchMove = (event: TouchEvent<HTMLElement>) => {
    if (!canSwipeRef.current || touchStartYRef.current === null || event.touches.length !== 1) {
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    const deltaY = touch.clientY - touchStartYRef.current;
    touchLastYRef.current = touch.clientY;

    if (deltaY < 0 && !startedInHeaderRef.current) {
      canSwipeRef.current = false;
      dragY.set(0);
      return;
    }

    if (deltaY > 0) {
      dragY.set(deltaY);
    }
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (!canSwipeRef.current || touchStartYRef.current === null) return;
    const changedTouch = event.changedTouches[0];
    const endY = changedTouch?.clientY ?? touchLastYRef.current ?? touchStartYRef.current;
    const deltaY = endY - touchStartYRef.current;
    const elapsedMs = Math.max(1, Date.now() - touchStartTimeRef.current);
    const velocity = deltaY / elapsedMs;

    touchStartYRef.current = null;
    touchLastYRef.current = null;
    canSwipeRef.current = false;

    if (
      deltaY >= SHEET_STACK_MOTION.swipeThresholdPx ||
      (deltaY >= 45 && velocity >= SHEET_STACK_MOTION.swipeVelocityThreshold)
    ) {
      onClose();
      return;
    }

    animate(dragY, 0, { duration: 0.24, ease: EDITORIAL_EASE });
  };

  const hasActiveFilters = activeFilter !== 'all' || searchQuery.trim().length > 0;
  const sheetTransition = prefersReducedMotion
    ? { duration: MOTION_DURATION.reducedFade, ease: EDITORIAL_EASE }
    : { duration: MOTION_DURATION.sheet, ease: EDITORIAL_EASE };

  return createPortal(
    <AnimatePresence onExitComplete={onExitComplete}>
      {open ? (
        <motion.div
          className={styles.backdrop}
          initial={{ opacity: 0, pointerEvents: 'auto' }}
          animate={{ opacity: 1, pointerEvents: 'auto' }}
          exit={{ opacity: 0, pointerEvents: 'none' }}
          transition={sheetTransition}
          onClick={(event) => {
            if (!suspended && event.target === event.currentTarget) {
              onClose();
            }
          }}
        >
          <motion.section
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            tabIndex={-1}
            className={styles.sheet}
            initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%', opacity: 0.96 }}
            animate={prefersReducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%', opacity: 0.96 }}
            transition={sheetTransition}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            <motion.div
              className={styles.sheetInner}
              style={prefersReducedMotion ? undefined : { y: dragY }}
            >
              <header className={styles.header}>
                <div className={styles.grabHandleRow} aria-hidden="true">
                  <span className={styles.grabHandle} />
                </div>
                <div className={styles.headerInner}>
                  <div className={styles.titleGroup}>
                    <Heading as="h2" size="xl" id={headingId}>
                      All medical camps
                    </Heading>
                    <Tag tone="navy" size="sm">
                      {String(camps.length)} {camps.length === 1 ? 'camp' : 'camps'}
                    </Tag>
                  </div>
                  <Button
                    buttonRef={closeButtonRef}
                    variant="quiet"
                    size="sm"
                    leftIcon={X}
                    aria-label="Close all medical camps"
                    onClick={onClose}
                  >
                    Close
                  </Button>
                </div>
              </header>

              <div ref={bodyRef} className={styles.body}>
                <div className={styles.bodyInner}>
                  <div className={styles.controlsBar}>
                    <div className={styles.chipsRow} role="group" aria-label="Filter camps by year">
                      {chips.map((chip) => {
                        const isActive = activeFilter === chip.value;
                        return (
                          <button
                            key={chip.value}
                            type="button"
                            aria-pressed={isActive}
                            className={cn(styles.chipButton, isActive && styles.chipButtonActive)}
                            onClick={() => setSelectedFilter(chip.value)}
                          >
                            <span>{chip.label}</span>
                            <span className={styles.chipCount}>({String(chip.count)})</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className={styles.searchWrap}>
                      <Icon icon={Search} size="sm" className={styles.searchIcon} />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder="Search by village or venue..."
                        aria-label="Search camps by village or venue"
                        className={styles.searchInput}
                      />
                      {searchQuery.trim().length > 0 ? (
                        <button
                          type="button"
                          className={styles.clearSearchBtn}
                          onClick={() => setSearchQuery('')}
                        >
                          Clear
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {hasActiveFilters ? (
                    <div className={styles.resultSummary}>
                      <Text size="xs" tone="muted" measure={false}>
                        Showing {String(filteredCamps.length)} of {String(camps.length)} published
                        camps
                      </Text>
                    </div>
                  ) : null}

                  {filteredCamps.length === 0 ? (
                    <div className={styles.emptyState}>
                      <Heading as="h3" size="lg" tone="navy">
                        No camps match your search
                      </Heading>
                      <Text size="sm" tone="muted">
                        Try a different village name, venue keyword, or clear your active year
                        filter.
                      </Text>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setSelectedFilter('all');
                          setSearchQuery('');
                        }}
                      >
                        Clear filters
                      </Button>
                    </div>
                  ) : (
                    <div className={styles.grid}>
                      {filteredCamps.map((camp, index) => {
                        const dateDisplay = camp.dateDisplay.trim() || tbaLabel;
                        const beneficiaries =
                          camp.beneficiariesCount !== null ? camp.beneficiariesDisplay : tbaLabel;
                        const leadPhoto = camp.photos[0];
                        const undated = isUndatedCamp(camp);

                        return (
                          <motion.div
                            key={camp.id}
                            initial={
                              prefersReducedMotion ? { opacity: 0, y: 0 } : { opacity: 0, y: 12 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: prefersReducedMotion
                                ? MOTION_DURATION.reducedFade
                                : MOTION_DURATION.short,
                              delay: prefersReducedMotion ? 0 : Math.min(index, 10) * 0.04,
                              ease: EDITORIAL_EASE,
                            }}
                          >
                            <button
                              type="button"
                              className={styles.campCardButton}
                              onClick={() => onSelectCamp(camp)}
                            >
                              <div className={styles.cardContent}>
                                <div className={styles.cardTopMeta}>
                                  <span
                                    className={cn(styles.cardDate, undated && styles.cardDateTba)}
                                  >
                                    {dateDisplay}
                                  </span>
                                  <Tag tone={STATUS_META[camp.status].tone} size="sm">
                                    {STATUS_META[camp.status].label}
                                  </Tag>
                                </div>

                                <Heading as="h3" size="lg" tone="navy">
                                  {camp.venue}
                                </Heading>

                                <div className={styles.cardMetaLine}>
                                  <span className={styles.cardMetaItem}>
                                    <Icon icon={MapPin} size="xs" />
                                    <span>{camp.location}</span>
                                  </span>
                                  <span className={styles.cardMetaItem}>
                                    <Icon icon={Clock} size="xs" />
                                    <span>{camp.timeWindow}</span>
                                  </span>
                                  <span className={styles.cardMetaItem}>
                                    <Icon icon={Users} size="xs" />
                                    <span>{beneficiaries}</span>
                                  </span>
                                </div>

                                <div className={styles.cardTags}>
                                  {camp.servicesProvided.map((svc) => (
                                    <Tag key={svc} tone="neutral" size="sm">
                                      {svc}
                                    </Tag>
                                  ))}
                                </div>

                                <span className={styles.cardCta}>
                                  <span>{readStoryLabel}</span>
                                  <Icon icon={ArrowRight} size="xs" />
                                </span>
                              </div>

                              <div className={styles.cardPhoto}>
                                <SmartImage
                                  src={leadPhoto?.src ?? ''}
                                  alt={leadPhoto?.alt ?? `${camp.venue} medical camp`}
                                  size="thumb"
                                  aspectRatio="4 / 3"
                                  placeholderTitle={leadPhoto?.caption ?? camp.venue}
                                />
                              </div>
                            </button>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.section>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
