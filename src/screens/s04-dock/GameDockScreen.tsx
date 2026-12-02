import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { GAME_REGISTRY } from '@/games/index';
import type { GameMeta } from '@/games/types';
import { GamePinCard } from '@/games/shared/GamePinCard';
import { createSession } from '@/data/api';
import { useConfigStore } from '@/state/config';
import { useSessionStore } from '@/state/session';
import type { ScreenRoute } from '@/shell/Router';
import { Button, Chip, EmptyState } from '@/shell/ui/components';
import '@/screens/screens.css';

export function GameDockScreen({
  onLaunchGame,
  onBack,
}: {
  onLaunchGame: (route: ScreenRoute) => void;
  onBack: () => void;
}) {
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const difficulty = useSessionStore((s) => s.difficulty);
  const setDifficulty = useSessionStore((s) => s.setDifficulty);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setMode = useSessionStore((s) => s.setMode);

  const searchQuery = useConfigStore((s) => s.searchQuery);
  const setSearchQuery = useConfigStore((s) => s.setSearchQuery);

  const [pendingGame, setPendingGame] = useState<GameMeta | null>(null);
  const [countdownIdx, setCountdownIdx] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingGame) {
        e.preventDefault();
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, pendingGame]);

  useEffect(() => {
    if (!pendingGame) return;

    if (countdownIdx >= COPY.s04Dock.countdown.length) {
      onLaunchGame(pendingGame.route);
      return;
    }

    const delay = countdownIdx === 3 ? 350 : 280;
    const t = window.setTimeout(() => {
      setCountdownIdx((i) => i + 1);
    }, delay);

    return () => window.clearTimeout(t);
  }, [pendingGame, countdownIdx, onLaunchGame]);

  const handlePickGame = async (game: GameMeta) => {
    if (pendingGame) return;
    setMode('quick');
    setCountdownIdx(0);
    setPendingGame(game);

    const res = await createSession({
      nickname: nickname || 'GUEST',
      category,
      mode: 'quick',
      difficulty,
    });
    setSessionId(res.id);
  };

  const visibleGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GAME_REGISTRY;
    return GAME_REGISTRY.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.story.toLowerCase().includes(q) ||
        g.algorithm.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  return (
    <div className="page-band-canvas" style={{ flex: 1 }}>
      <div className="page-section-tight" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-lg)' }}>
          <div>
            <h1 className="t-heading-xl">
              {searchQuery.trim() ? `Games matching “${searchQuery.trim()}”` : 'Games'}
            </h1>
            <p className="t-body-sm" style={{ color: 'var(--mute)', margin: 'var(--sp-xxs) 0 0' }}>
              {visibleGames.length} {visibleGames.length === 1 ? 'game' : 'games'} · {difficulty.toUpperCase()} tier
            </p>
          </div>

          <div style={{ display: 'flex', gap: 'var(--sp-sm)', alignItems: 'center', flexWrap: 'wrap' }}>
            {COPY.difficulties.map((d) => (
              <Chip
                key={d.id}
                selected={difficulty === d.id}
                onClick={() => setDifficulty(d.id)}
              >
                {d.label}
              </Chip>
            ))}
            <Button variant="ghost" onClick={onBack}>
              {COPY.s03Mode.back}
            </Button>
          </div>
        </div>

        {visibleGames.length === 0 ? (
          <div className="ui-card-soft">
            <EmptyState
              title="No matching games"
              body="Clear the search box to see all 5 games."
              actionLabel="Show all 5 games"
              onAction={() => setSearchQuery('')}
            />
          </div>
        ) : (
          <div className="games-five-grid">
            {visibleGames.map((game) => {
              const maxSecs = Math.round(game.timeLimitMs[difficulty] / 1000);
              return (
                <GamePinCard
                  key={game.id}
                  game={game}
                  subtitle={`${maxSecs}s · ${game.story}`}
                  actionLabel="Play"
                  onClick={() => void handlePickGame(game)}
                />
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {pendingGame && countdownIdx < COPY.s04Dock.countdown.length && (
          <motion.div
            className="ui-modal-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="ui-modal-card"
              style={{
                width: 360,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--sp-lg)',
              }}
            >
              <span className="t-heading-md" style={{ color: 'var(--mute)' }}>
                {pendingGame.name}
              </span>
              <motion.div
                key={countdownIdx}
                initial={motionSpec.countdownPop.initial}
                animate={motionSpec.countdownPop.animate}
                exit={motionSpec.countdownPop.exit}
                transition={motionSpec.countdownPop.transition}
                className="t-display-xl"
                style={{
                  color: countdownIdx === 3 ? 'var(--primary)' : 'var(--ink)',
                }}
              >
                {COPY.s04Dock.countdown[countdownIdx]}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
