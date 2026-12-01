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
  stiffness: 340,
  damping: 30,
};

export const motionSpec = {
  bootWipe: {
    initial: { scaleX: 0, originX: 0 },
    animate: { scaleX: 1 },
    transition: { duration: 0.7, ease: EASINGS.easeOut },
  },

  panelIn: {
    initial: { opacity: 0, y: 6 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, transition: { duration: 0.12, ease: EASINGS.easeIn } },
    transition: { duration: DURATIONS.dur3, ease: EASINGS.easeOut },
  },

  modalOpen: {
    initial: { scale: 0.96, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: 0.98, opacity: 0, transition: { duration: DURATIONS.dur2, ease: EASINGS.easeIn } },
    transition: SPRING,
  },

  countdownPop: {
    initial: { scale: 0.84, opacity: 0 },
    animate: { scale: [0.84, 1.04, 1], opacity: 1 },
    exit: { opacity: 0, transition: { duration: 0.12 } },
    transition: { duration: 0.24, ease: EASINGS.easeOut },
  },

  hudTimerWarn: {
    animate: { scale: [1, 1.04, 1] },
    transition: { duration: 1, repeat: Infinity, ease: EASINGS.easeInOut },
  },

  statCount: {
    durationMs: 900,
    ease: EASINGS.easeOut,
  },

  toastIn: {
    initial: { y: -12, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: -12, opacity: 0, transition: { duration: DURATIONS.dur2, ease: EASINGS.easeIn } },
    transition: { duration: DURATIONS.dur3, ease: EASINGS.easeOut },
  },
};
