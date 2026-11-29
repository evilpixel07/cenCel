import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { Card } from '@/shell/ui/components';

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
    <div style={{ width: '100%', maxWidth: 620, display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
      <motion.div
        initial={motionSpec.bootWipe.initial}
        animate={motionSpec.bootWipe.animate}
        transition={motionSpec.bootWipe.transition}
        style={{
          height: 6,
          width: '100%',
          background: 'var(--brand)',
          borderRadius: 'var(--r-pill)',
        }}
      />
      <Card>
        <div className="ui-terminal">
          {COPY.s00Boot.lines.slice(0, visibleLines).map((line) => (
            <div key={line}>
              <span className="ui-terminal-prompt">boot@brainiac:~$ </span>
              <span>{line}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
