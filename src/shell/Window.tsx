import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import { motionSpec } from '@/design/motion';
import { IconButton } from '@/shell/ui/components';

interface WindowProps {
  title: string;
  onClose?: () => void;
  children: ReactNode;
  width?: number | string;
}

/** Modal card following design.md's modal-card spec (32px radius, 32px padding, 16px ambient shadow) */
export function Window({ title, onClose, children, width = 480 }: WindowProps) {
  return (
    <motion.section
      className="ui-modal-card"
      style={{ width }}
      initial={motionSpec.modalOpen.initial}
      animate={motionSpec.modalOpen.animate}
      exit={motionSpec.modalOpen.exit}
      transition={motionSpec.modalOpen.transition}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 'var(--sp-lg)',
          marginBottom: 'var(--sp-xl)',
        }}
      >
        <h2 className="t-heading-lg">{title}</h2>
        {onClose && (
          <IconButton onClick={onClose} aria-label="Close modal">
            ×
          </IconButton>
        )}
      </div>
      <div>{children}</div>
    </motion.section>
  );
}
