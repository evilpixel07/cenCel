import { useEffect } from 'react';
import { COPY } from '@/content/copy';
import { createSession } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { Button, Card, Chip } from '@/shell/ui/components';

export function ModeScreen({
  onQuickPlay,
  onGauntlet,
  onBack,
}: {
  onQuickPlay: () => void;
  onGauntlet: () => void;
  onBack: () => void;
}) {
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const difficulty = useSessionStore((s) => s.difficulty);
  const setDifficulty = useSessionStore((s) => s.setDifficulty);
  const setMode = useSessionStore((s) => s.setMode);
  const startGauntlet = useSessionStore((s) => s.startGauntlet);
  const setSessionId = useSessionStore((s) => s.setSessionId);

  const handleStartGauntlet = async () => {
    startGauntlet();
    const res = await createSession({
      nickname: nickname || 'GUEST',
      category,
      mode: 'gauntlet',
      difficulty,
    });
    setSessionId(res.id);
    onGauntlet();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack]);

  return (
    <div style={{ width: '100%', maxWidth: 880, display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="t-h1">{COPY.s03Mode.heading}</h1>
        <Button variant="ghost" onClick={onBack}>
          {COPY.s03Mode.back}
        </Button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-5)' }}>
        <Card
          interactive
          onClick={() => {
            setMode('quick');
            onQuickPlay();
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', height: '100%', justifyContent: 'space-between' }}>
            <div>
              <span className="t-micro" style={{ color: 'var(--you)' }}>
                {COPY.s03Mode.quickPlay.meta}
              </span>
              <h2 className="t-h2" style={{ marginTop: 'var(--sp-2)' }}>
                {COPY.s03Mode.quickPlay.title}
              </h2>
              <p className="t-body" style={{ color: 'var(--ink-soft)' }}>
                {COPY.s03Mode.quickPlay.body}
              </p>
            </div>
            <Button
              variant="primary"
              onClick={(e) => {
                e.stopPropagation();
                setMode('quick');
                onQuickPlay();
              }}
            >
              {COPY.s03Mode.quickPlay.action}
            </Button>
          </div>
        </Card>

        <Card
          interactive
          onClick={handleStartGauntlet}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', height: '100%', justifyContent: 'space-between' }}>
            <div>
              <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
                {COPY.s03Mode.gauntlet.meta}
              </span>
              <h2 className="t-h2" style={{ marginTop: 'var(--sp-2)' }}>
                {COPY.s03Mode.gauntlet.title}
              </h2>
              <p className="t-body" style={{ color: 'var(--ink-soft)' }}>
                {COPY.s03Mode.gauntlet.body}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={(e) => {
                e.stopPropagation();
                void handleStartGauntlet();
              }}
            >
              {COPY.s03Mode.gauntlet.action}
            </Button>
          </div>
        </Card>
      </div>

      <Card>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
            {COPY.s03Mode.difficultyLabel}
          </span>
          {COPY.difficulties.map((d) => (
            <Chip
              key={d.id}
              selected={difficulty === d.id}
              onClick={() => setDifficulty(d.id)}
            >
              {d.label}
            </Chip>
          ))}
        </div>
      </Card>
    </div>
  );
}
