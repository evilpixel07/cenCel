import { useEffect } from 'react';
import { COPY } from '@/content/copy';
import { createSession } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { Button, Chip, PinOverlayPill } from '@/shell/ui/components';
import { PinArtwork } from '@/shell/ui/PinArtwork';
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
              Playing as {nickname || 'Guest'} · Select a match format and difficulty tier.
            </p>
          </div>
          <Button variant="ghost" onClick={onBack}>
            {COPY.s03Mode.back}
          </Button>
        </div>

        <div className="mode-grid">
          {/* Quick Play Feature Card */}
          <div className="ui-feature-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
              <div className="ui-pin-card" style={{ aspectRatio: '16 / 10' }}>
                <PinArtwork kind="maze" />
                <div className="pin-top-badges">
                  <PinOverlayPill>{COPY.s03Mode.quickPlay.meta}</PinOverlayPill>
                </div>
              </div>
              <div>
                <h2 className="t-heading-xl">{COPY.s03Mode.quickPlay.title}</h2>
                <p className="t-body-md" style={{ margin: 'var(--sp-sm) 0 0' }}>
                  {COPY.s03Mode.quickPlay.body} Pick any single puzzle from the discovery grid and compare your run against the optimal solver.
                </p>
              </div>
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

          {/* Gauntlet Feature Card */}
          <div className="ui-feature-card-soft" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
              <div className="ui-pin-card" style={{ aspectRatio: '16 / 10' }}>
                <PinArtwork kind="gauntlet" />
                <div className="pin-top-badges">
                  <PinOverlayPill>{COPY.s03Mode.gauntlet.meta}</PinOverlayPill>
                </div>
              </div>
              <div>
                <h2 className="t-heading-xl">{COPY.s03Mode.gauntlet.title}</h2>
                <p className="t-body-md" style={{ margin: 'var(--sp-sm) 0 0' }}>
                  {COPY.s03Mode.gauntlet.body} Conquer all five puzzles consecutively for a Grand Brainiac standing.
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              style={{ alignSelf: 'flex-start' }}
              onClick={() => void handleStartGauntlet()}
            >
              {COPY.s03Mode.gauntlet.action} →
            </Button>
          </div>
        </div>

        <div className="ui-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--sp-lg)', flexWrap: 'wrap' }}>
          <div>
            <div className="t-body-strong">Difficulty tier</div>
            <div className="t-body-sm" style={{ color: 'var(--mute)' }}>
              Higher tiers tighten time limits and increase puzzle complexity.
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
      </div>
    </div>
  );
}
