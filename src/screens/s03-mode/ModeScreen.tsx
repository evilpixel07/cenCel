import { useEffect } from 'react';
import { COPY } from '@/content/copy';
import { createSession } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { Button, Card, Chip, PinOverlayPill } from '@/shell/ui/components';
import '@/screens/screens.css';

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
    <div className="page-band-soft" style={{ flex: 1 }}>
      <div className="page-section-tight" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xxl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-lg)' }}>
          <div>
            <h1 className="t-display-lg">{COPY.s03Mode.heading}</h1>
            <p className="t-body-md" style={{ color: 'var(--mute)', margin: 'var(--sp-xs) 0 0' }}>
              Playing as {nickname || 'Guest'} · Choose Quick Play or the 5-game Gauntlet.
            </p>
          </div>
          <Button variant="ghost" onClick={onBack}>
            {COPY.s03Mode.back}
          </Button>
        </div>

        <div className="mode-grid">
          <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)', height: '100%', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)', alignItems: 'flex-start' }}>
                <PinOverlayPill style={{ background: 'var(--surface-card)' }}>{COPY.s03Mode.quickPlay.meta}</PinOverlayPill>
                <h2 className="t-heading-xl">{COPY.s03Mode.quickPlay.title}</h2>
                <p className="t-body-md" style={{ margin: 0 }}>
                  {COPY.s03Mode.quickPlay.body} Pick any of the 5 games and compare your score with the optimal solver.
                </p>
              </div>
              <Button
                variant="primary"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => {
                  setMode('quick');
                  onQuickPlay();
                }}
              >
                {COPY.s03Mode.quickPlay.action} →
              </Button>
            </div>
          </Card>

          <Card soft>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)', height: '100%', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)', alignItems: 'flex-start' }}>
                <PinOverlayPill>{COPY.s03Mode.gauntlet.meta}</PinOverlayPill>
                <h2 className="t-heading-xl">{COPY.s03Mode.gauntlet.title}</h2>
                <p className="t-body-md" style={{ margin: 0 }}>
                  {COPY.s03Mode.gauntlet.body} Play all 5 games consecutively for a Grand Brainiac score.
                </p>
              </div>
              <Button
                variant="secondary"
                style={{ alignSelf: 'flex-start' }}
                onClick={() => void handleStartGauntlet()}
              >
                {COPY.s03Mode.gauntlet.action} →
              </Button>
            </div>
          </Card>
        </div>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-lg)', flexWrap: 'wrap' }}>
            <div>
              <div className="t-body-strong">Difficulty</div>
              <div className="t-body-sm" style={{ color: 'var(--mute)' }}>
                Higher tiers reduce time limits and increase puzzle complexity.
              </div>
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-sm)', flexWrap: 'wrap' }}>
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
          </div>
        </Card>
      </div>
    </div>
  );
}
