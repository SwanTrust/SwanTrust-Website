import { cloneElement, isValidElement, useId, useState, type ReactElement } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { MOTION_DURATION, useEditorialMotion } from '@/lib/motion';
import styles from './Tooltip.module.css';

export type TooltipPlacement = 'top' | 'bottom';

export interface TooltipProps {
  content: string;
  placement?: TooltipPlacement;
  children: ReactElement<{ 'aria-describedby'?: string }>;
}

export function Tooltip({ content, placement = 'top', children }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const { transition } = useEditorialMotion();

  const trigger = isValidElement(children)
    ? cloneElement(children, {
        'aria-describedby': open ? tooltipId : undefined,
      })
    : children;

  return (
    <span
      className={styles.wrapper}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false);
        }
      }}
    >
      {trigger}
      <AnimatePresence>
        {open ? (
          <motion.span
            id={tooltipId}
            role="tooltip"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transition(MOTION_DURATION.fast)}
            className={cn(styles.bubble, placement === 'bottom' ? styles.bottom : styles.top)}
          >
            {content}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}
