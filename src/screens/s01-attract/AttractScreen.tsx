import { useEffect, useState } from 'react';
import { COPY } from '@/content/copy';
import { fetchTopToday, type TopTodayEntry } from '@/data/api';
import { GAME_REGISTRY } from '@/games/index';
import { GamePinCard } from '@/games/shared/GamePinCard';
import { Button, PinOverlayPill } from '@/shell/ui/components';
import '@/screens/screens.css';

export function AttractScreen({
  onStart,
  onSeeBoard,
}: {
  onStart: () => void;
  onSeeBoard: () => void;
}) {
  const [topToday, setTopToday] = useState<TopTodayEntry | null>(null);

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
    <section className="page-band-soft" style={{ flex: 1 }}>
      <div className="page-section">
        <div className="hero-header">
          {topToday && (
            <PinOverlayPill style={{ border: '1px solid var(--hairline)' }}>
              {COPY.s01Attract.topToday}: {topToday.nickname} · {topToday.score.toLocaleString()}
            </PinOverlayPill>
          )}

          <h1 className="t-display-xl">Outsmart the machine</h1>

          <p className="t-body-md" style={{ color: 'var(--body)', maxWidth: 540, margin: 0 }}>
            Play five fast puzzle games, then watch classic computer science algorithms solve each board beside your run.
          </p>

          <div style={{ display: 'flex', gap: 'var(--sp-md)', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
            <Button variant="secondary" onClick={onStart}>
              {COPY.s01Attract.pressStart}
            </Button>
            <Button variant="ghost" onClick={onSeeBoard}>
              Leaderboard →
            </Button>
          </div>
        </div>

        {/* The 5 games — shown once with simple, clear names */}
        <div className="games-five-grid" style={{ marginTop: 'var(--sp-xxl)' }}>
          {GAME_REGISTRY.map((game) => (
            <GamePinCard
              key={game.id}
              game={game}
              subtitle={game.tagline}
              onClick={onStart}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
