import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { BrainMarkIcon } from '@/shell/icons';

export function BootScreen({ onDone }: { onDone: () => void }) {
  const [visibleLines, setVisibleLines] = useState(1);

  useEffect(() => {
    const total = COPY.s00Boot.lines.length;
    const stepTimer = window.setInterval(() => {
      setVisibleLines((prev) => {
        if (prev >= total) {
          window.clearInterval(stepTimer);
          return prev;
        }
        return prev + 1;
      });
    }, 220);

    const doneTimer = window.setTimeout(onDone, 1400);

    return () => {
      window.clearInterval(stepTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div className="shell-centered page-band-soft">
      <div className="ui-modal-card" style={{ width: 480, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)', alignItems: 'center' }}>
        <span className="shell-brand-badge" style={{ width: 48, height: 48 }} aria-hidden="true">
          <BrainMarkIcon size={24} />
        </span>

        <div>
          <h1 className="t-heading-lg">Preparing Brainiac Arcade</h1>
          <p className="t-body-sm" style={{ color: 'var(--mute)', margin: 'var(--sp-xs) 0 0' }}>
            {COPY.s00Boot.lines[Math.min(visibleLines - 1, COPY.s00Boot.lines.length - 1)]}
          </p>
        </div>

        <div style={{ width: '100%', height: 6, background: 'var(--secondary-bg)', borderRadius: 'var(--r-full)', overflow: 'hidden' }}>
          <motion.div
            initial={motionSpec.bootWipe.initial}
            animate={motionSpec.bootWipe.animate}
            transition={motionSpec.bootWipe.transition}
            style={{
              height: '100%',
              width: '100%',
              background: 'var(--primary)',
              borderRadius: 'var(--r-full)',
            }}
          />
        </div>
      </div>
    </div>
  );
}
