import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { motionSpec } from '@/design/motion';

interface WindowProps {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  width?: number | string;
}

export function Window({ title, onClose, children, width = 680 }: WindowProps) {
  return (
    <motion.section
      className="win-frame"
      style={{ width }}
      initial={motionSpec.windowOpen.initial}
      animate={motionSpec.windowOpen.animate}
      exit={motionSpec.windowOpen.exit}
      transition={motionSpec.windowOpen.transition}
      role="dialog"
      aria-label={title}
    >
      <div className="win-titlebar">
        <div className="win-titlebar-left">
          <div className="win-dots">
            <button
              type="button"
              className="win-dot win-dot-close"
              onClick={onClose}
              aria-label="Close window"
              disabled={!onClose}
            />
            <span className="win-dot win-dot-min" aria-hidden="true" />
            <span className="win-dot win-dot-max" aria-hidden="true" />
          </div>
          <span className="t-body-strong" style={{ fontSize: '16px' }}>
            {title}
          </span>
        </div>

        {onClose && (
          <button
            type="button"
            className="win-close-btn"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        )}
      </div>
      <div className="win-body">{children}</div>
    </motion.section>
  );
}
