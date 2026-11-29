import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { fetchTopToday, type TopTodayEntry } from '@/data/api';
import { Button, Card } from '@/shell/ui/components';
import { BrainMarkIcon } from '@/shell/icons';

export function AttractScreen({
  onStart,
  onSeeBoard,
}: {
  onStart: () => void;
  onSeeBoard: () => void;
}) {
  const [lineIdx, setLineIdx] = useState(0);
  const [topToday, setTopToday] = useState<TopTodayEntry | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLineIdx((i) => (i + 1) % COPY.app.rotatingLines.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetchTopToday().then((entry) => {
      if (active) setTopToday(entry);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'A') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <Card>
      <div
        style={{
          maxWidth: 680,
          padding: 'var(--sp-5) var(--sp-6)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 'var(--sp-5)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <motion.div
          animate={motionSpec.glitchFlicker.animate}
          transition={motionSpec.glitchFlicker.transition}
          style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)' }}
        >
          <span style={{ color: 'var(--brand)', display: 'inline-flex' }}>
            <BrainMarkIcon size={48} />
          </span>
          <h1 className="t-display">{COPY.s01Attract.headline}</h1>
        </motion.div>

        <p className="t-h2" style={{ color: 'var(--brand-strong)' }}>
          {COPY.s01Attract.tagline}
        </p>

        <p className="t-body" style={{ color: 'var(--ink-soft)', minHeight: 28, margin: 0 }}>
          {COPY.app.rotatingLines[lineIdx]}
        </p>

        <div style={{ marginTop: 'var(--sp-2)', display: 'flex', gap: 'var(--sp-4)' }}>
          <Button variant="primary" onClick={onStart}>
            {COPY.s01Attract.pressStart}
          </Button>
          <Button variant="secondary" onClick={onSeeBoard}>
            HALL OF BRAINIACS
          </Button>
        </div>

        {topToday && (
          <div
            style={{
              marginTop: 'var(--sp-2)',
              padding: 'var(--sp-2) var(--sp-5)',
              background: 'var(--algo-fill)',
              borderRadius: 'var(--r-pill)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--sp-3)',
            }}
          >
            <span className="t-micro" style={{ color: 'var(--algo-strong)' }}>
              {COPY.s01Attract.topToday}
            </span>
            <span className="t-mono" style={{ color: 'var(--ink)', fontWeight: 700 }}>
              {topToday.nickname} · {topToday.score}
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
