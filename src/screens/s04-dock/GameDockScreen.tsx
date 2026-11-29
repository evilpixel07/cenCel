import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { GAME_REGISTRY } from '@/games/index';
import type { GameMeta } from '@/games/types';
import { createSession } from '@/data/api';
import { useSessionStore } from '@/state/session';
import type { ScreenRoute } from '@/shell/Router';
import { Button, Chip, GameCard } from '@/shell/ui/components';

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

  return (
    <div style={{ width: '100%', maxWidth: 1120, display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-4)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-5)' }}>
          <h1 className="t-h1">{COPY.s04Dock.heading}</h1>
          <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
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
        <Button variant="ghost" onClick={onBack}>
          {COPY.s03Mode.back}
        </Button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 'var(--sp-5)',
        }}
      >
        {GAME_REGISTRY.map((game) => {
          const Icon = game.icon;
          const maxSecs = Math.round(game.timeLimitMs[difficulty] / 1000);
          return (
            <GameCard
              key={game.id}
              icon={<Icon size={40} />}
              name={game.name}
              story={`${game.story} (${maxSecs} s max)`}
              algorithmTag={game.algorithmTag}
              onClick={() => handlePickGame(game)}
            />
          );
        })}
      </div>

      <AnimatePresence>
        {pendingGame && countdownIdx < COPY.s04Dock.countdown.length && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'var(--overlay)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 55,
              gap: 'var(--sp-4)',
            }}
          >
            <span className="t-h3" style={{ color: 'var(--ink-soft)' }}>
              {pendingGame.name}
            </span>
            <motion.div
              key={countdownIdx}
              initial={motionSpec.countdownPop.initial}
              animate={motionSpec.countdownPop.animate}
              exit={motionSpec.countdownPop.exit}
              transition={motionSpec.countdownPop.transition}
              className="t-display"
              style={{
                fontSize: 96,
                lineHeight: '104px',
                color: countdownIdx === 3 ? 'var(--brand-strong)' : 'var(--ink)',
              }}
            >
              {COPY.s04Dock.countdown[countdownIdx]}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
