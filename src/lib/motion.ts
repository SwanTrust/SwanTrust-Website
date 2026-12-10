import { useReducedMotionConfig, type Transition, type Variants } from 'framer-motion';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MOTION_DURATION = {
  short: 0.4,
  medium: 0.54,
  long: 0.82,
  fast: 0.4,
  base: 0.54,
  slow: 0.82,
  word: 0.58,
  curtain: 0.78,
  timeline: 0.88,
  sheet: 0.58,
  bgShift: 0.65,
  reducedFade: 0.2,
  instant: 0.01,
} as const;

export const SHEET_STACK_MOTION = {
  pageScale: 0.94,
  pageOffsetY: 14,
  swipeThresholdPx: 110,
  swipeVelocityThreshold: 0.5,
} as const;

export const MOTION_STAGGER = {
  heroWords: 0.09,
  gallery: 0.07,
  default: 0.08,
} as const;

export const MOTION_DISTANCE = {
  subtle: 12,
  reveal: 16,
  overlay: 16,
  heroParallax: 26,
} as const;

export const OUTREACH_LOOP_SECONDS = 34;

export const EDITORIAL_TRANSITION: Transition = {
  duration: MOTION_DURATION.base,
  ease: EDITORIAL_EASE,
};

export const REVEAL_VIEWPORT = {
  once: true,
  amount: 0.16,
} as const;

export const REDUCED_REVEAL_VIEWPORT = {
  once: true,
  amount: 'some',
} as const;

export type RevealDirection = 'up' | 'down' | 'left' | 'right' | 'none';

export function getDirectionalOffset(direction: RevealDirection, distance: number) {
  switch (direction) {
    case 'up':
      return { x: 0, y: distance };
    case 'down':
      return { x: 0, y: -distance };
    case 'left':
      return { x: distance, y: 0 };
    case 'right':
      return { x: -distance, y: 0 };
    case 'none':
      return { x: 0, y: 0 };
  }
}

export function createRevealVariants(
  direction: RevealDirection = 'up',
  delay = 0,
  reducedMotion = false,
): Variants {
  if (reducedMotion) {
    return {
      hidden: { opacity: 0, x: 0, y: 0 },
      visible: {
        opacity: 1,
        x: 0,
        y: 0,
        transition: { duration: MOTION_DURATION.reducedFade, ease: EDITORIAL_EASE },
      },
    };
  }
  const offset = getDirectionalOffset(direction, MOTION_DISTANCE.reveal);
  return {
    hidden: { opacity: 0, x: offset.x, y: offset.y },
    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      transition: {
        duration: MOTION_DURATION.base,
        delay,
        ease: EDITORIAL_EASE,
      },
    },
  };
}

export function createStaggerVariants(staggerSeconds = 0.08, reducedMotion = false): Variants {
  return {
    hidden: {},
    visible: {
      transition: reducedMotion
        ? { staggerChildren: 0, delayChildren: 0 }
        : { staggerChildren: staggerSeconds, delayChildren: 0.04 },
    },
  };
}

export const fadeUpVariants: Variants = createRevealVariants('up', 0, false);
export const staggerContainerVariants: Variants = createStaggerVariants(0.08, false);

export const modalOverlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: MOTION_DURATION.fast, ease: EDITORIAL_EASE } },
  exit: { opacity: 0, transition: { duration: MOTION_DURATION.fast, ease: EDITORIAL_EASE } },
};

export const reducedFadeOverlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: MOTION_DURATION.reducedFade, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    transition: { duration: MOTION_DURATION.reducedFade, ease: EDITORIAL_EASE },
  },
};

export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, y: MOTION_DISTANCE.overlay, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: MOTION_DURATION.base, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    y: MOTION_DISTANCE.subtle,
    scale: 0.98,
    transition: { duration: MOTION_DURATION.fast, ease: EDITORIAL_EASE },
  },
};

export const toastItemVariants: Variants = {
  hidden: { opacity: 0, y: MOTION_DISTANCE.subtle },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.fast, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    y: -MOTION_DISTANCE.subtle,
    transition: { duration: MOTION_DURATION.fast, ease: EDITORIAL_EASE },
  },
};

export const adminRouteVariants: Variants = {
  initial: { opacity: 0, y: MOTION_DISTANCE.subtle },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_DURATION.base, ease: EDITORIAL_EASE },
  },
  exit: {
    opacity: 0,
    y: -MOTION_DISTANCE.subtle,
    transition: { duration: MOTION_DURATION.fast, ease: EDITORIAL_EASE },
  },
};

export interface InteractiveMotionProps {
  whileHover?: { y?: number; scale?: number };
  whileTap?: { y?: number; scale?: number };
  transition: Transition;
}

export function createInteractiveMotion(reducedMotion = false): InteractiveMotionProps {
  if (reducedMotion) {
    return {
      transition: { duration: MOTION_DURATION.instant },
    };
  }
  return {
    whileHover: { y: -4 },
    whileTap: { y: 0, scale: 0.99 },
    transition: { duration: MOTION_DURATION.short, ease: EDITORIAL_EASE },
  };
}

export function useEditorialMotion() {
  const prefersReducedMotion = Boolean(useReducedMotionConfig());

  return {
    prefersReducedMotion,
    transition: (duration: number = MOTION_DURATION.medium, delay = 0): Transition =>
      prefersReducedMotion
        ? { duration: MOTION_DURATION.instant }
        : { duration, delay, ease: EDITORIAL_EASE },
    revealVariants: (direction: RevealDirection = 'up', delay = 0): Variants =>
      createRevealVariants(direction, delay, prefersReducedMotion),
    staggerVariants: (staggerSeconds = 0.08): Variants =>
      createStaggerVariants(staggerSeconds, prefersReducedMotion),
    interactiveProps: createInteractiveMotion(prefersReducedMotion),
  };
}
