import type { Transition } from 'framer-motion';

export const DURATIONS = {
  dur1: 0.09,
  dur2: 0.16,
  dur3: 0.24,
  dur4: 0.4,
  dur5: 0.6,
} as const;

export const EASINGS = {
  easeOut: [0.16, 1, 0.3, 1] as [number, number, number, number],
  easeInOut: [0.65, 0, 0.35, 1] as [number, number, number, number],
  easeIn: [0.4, 0, 1, 1] as [number, number, number, number],
};

export const SPRING: Transition = {
  type: 'spring',
  stiffness: 320,
  damping: 26,
};

/**
 * Named animation specifications matching 05-ui-design-system.md §7.2.
 * All components must import from here instead of inventing inline motion values.
 */
export const motionSpec = {
  bootWipe: {
    initial: { scaleX: 0, originX: 0 },
    animate: { scaleX: 1 },
    transition: { duration: 0.7, ease: EASINGS.easeOut },
  },

  panelIn: {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: 0.12, ease: EASINGS.easeIn } },
    transition: { duration: DURATIONS.dur3, ease: EASINGS.easeOut },
  },

  windowOpen: {
    initial: { scale: 0.96, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.98, opacity: 0, transition: { duration: DURATIONS.dur2, ease: EASINGS.easeIn } },
    transition: SPRING,
  },

  windowClose: {
    exit: { scale: 0.98, opacity: 0 },
    transition: { duration: DURATIONS.dur2, ease: EASINGS.easeIn },
  },

  dockHover: {
    y: -4,
    transition: { duration: DURATIONS.dur2, ease: EASINGS.easeOut },
  },

  dockLaunch: {
    scale: [1, 1.12, 1],
    transition: { duration: 0.32, ease: EASINGS.easeOut },
  },

  attractDrift: {
    animate: { x: [0, 24, 0], y: [0, 24, 0] },
    transition: { duration: 12, repeat: Infinity, ease: 'linear' as const },
  },

  attractScan: {
    animate: { y: [-20, 140], opacity: [0, 1, 1, 0] },
    transition: { duration: 2.4, repeat: Infinity, repeatDelay: 5.6, ease: 'linear' as const },
  },

  glitchFlicker: {
    animate: { x: [0, -2, 2, 0] },
    transition: { duration: 0.06, repeat: Infinity, repeatDelay: 6 },
  },

  countdownPop: {
    initial: { scale: 0.8, opacity: 0 },
    animate: { scale: [0.8, 1.05, 1], opacity: 1 },
    exit: { opacity: 0, transition: { duration: 0.12 } },
    transition: { duration: 0.24, ease: EASINGS.easeOut },
  },

  hudTimerWarn: {
    animate: { scale: [1, 1.04, 1] },
    transition: { duration: 1, repeat: Infinity, ease: EASINGS.easeInOut },
  },

  revealPartition: {
    initial: { scaleX: 0 },
    animate: { scaleX: 1 },
    transition: { duration: DURATIONS.dur4, ease: EASINGS.easeInOut },
  },

  trailDraw: {
    durationPerPx: 1 / 220,
  },

  frontierPulse: {
    initial: { scale: 0.4, opacity: 0.9 },
    animate: { scale: 1.4, opacity: 0 },
    transition: { duration: 0.32, ease: EASINGS.easeOut },
  },

  breathPop: {
    initial: { scale: 0.88, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    transition: { duration: 0.14, ease: EASINGS.easeOut },
  },

  queenDrops: {
    initial: { y: -16, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: { duration: 0.18, ease: EASINGS.easeOut },
  },

  queenRetreat: {
    animate: { y: -24, opacity: 0 },
    transition: { duration: DURATIONS.dur4, ease: EASINGS.easeIn },
  },

  typewriter: {
    charsPerSecond: 45,
    caretBlinkMs: 530,
  },

  statCount: {
    durationMs: 900,
    ease: EASINGS.easeOut,
  },

  rankPulse: {
    animate: { scale: [1, 1.02, 1] },
    transition: { duration: 0.7, repeat: 2, ease: EASINGS.easeInOut },
  },

  toastIn: {
    initial: { y: -12, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: -12, opacity: 0, transition: { duration: DURATIONS.dur2, ease: EASINGS.easeIn } },
    transition: { duration: DURATIONS.dur3, ease: EASINGS.easeOut },
  },

  focusRing: {
    duration: DURATIONS.dur1,
  },
};
