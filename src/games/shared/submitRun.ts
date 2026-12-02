import { createSession, submitScore } from '@/data/api';
import type { GameMeta, GameResult, RevealTrace } from '@/games/types';
import { useRunStore, type RevealRenderer } from '@/state/run';
import { useSessionStore } from '@/state/session';

export async function submitGameRun({
  game,
  seed,
  result,
  optimal,
  trace,
  renderReveal,
  onReveal,
}: {
  game: GameMeta;
  seed: number;
  result: GameResult;
  optimal: number;
  trace: RevealTrace;
  renderReveal: RevealRenderer;
  onReveal: () => void;
}): Promise<void> {
  const { nickname, category, mode, difficulty, sessionId, setSessionId } =
    useSessionStore.getState();

  let activeSessionId = sessionId;
  if (!activeSessionId || activeSessionId.startsWith('local-')) {
    const created = await createSession({
      nickname: nickname || 'GUEST',
      category,
      mode,
      difficulty,
    });
    activeSessionId = created.id;
    setSessionId(activeSessionId);
  }

  const { rank } = await submitScore({
    sessionId: activeSessionId,
    gameId: game.id,
    difficulty,
    score: result.score,
    solved: result.solved,
    moves: result.moves,
    timeMs: result.timeMs,
    optimal,
  });

  useRunStore.getState().setCompletedRun({
    game,
    seed,
    result,
    trace,
    rank,
    renderReveal,
  });

  onReveal();
}
