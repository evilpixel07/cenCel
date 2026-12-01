import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { computeScore } from '@/games/shared/scoring';
import { GameShell } from '@/games/shared/GameShell';
import { createSession, submitScore } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { useRunStore } from '@/state/run';
import { Card, Keycap } from '@/shell/ui/components';
import { readThemePalette } from '@/games/maze/render';
import {
  buildQueensRevealTrace,
  findConflicts,
  generateQueens,
  isQueensSolved,
  renderQueensBoard,
  type QueenPos,
} from './engine';

const CANVAS_W = 800;
const CANVAS_H = 520;

export function QueensScreen({
  onReveal,
  onQuit,
}: {
  onReveal: () => void;
  onQuit: () => void;
}) {
  const meta = GAMES_BY_ID.queens;
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const mode = useSessionStore((s) => s.mode);
  const difficulty = useSessionStore((s) => s.difficulty);
  const sessionId = useSessionStore((s) => s.sessionId);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setCompletedRun = useRunStore((s) => s.setCompletedRun);

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState(() => generateQueens(seed, difficulty));
  const [queens, setQueens] = useState<QueenPos[]>([]);
  const [placements, setPlacements] = useState(0);
  const [cursor, setCursor] = useState<QueenPos>({ row: 0, col: 0 });
  const [finished, setFinished] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  const elapsedRef = useRef(0);

  const finishGame = useCallback(
    async (solved: boolean, finalQueens: QueenPos[], totalPlacements: number, elapsedMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);

      const eff = instance.n / Math.max(totalPlacements, instance.n);
      const score = computeScore({
        solved,
        difficulty,
        efficiencyFactor: eff,
        elapsedMs,
        timeLimitMs: meta.timeLimitMs[difficulty],
      });

      const trace = buildQueensRevealTrace(instance, finalQueens, totalPlacements, elapsedMs);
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
        gameId: 'queens',
        difficulty,
        score,
        solved,
        moves: totalPlacements,
        timeMs: Math.round(elapsedMs),
        optimal: instance.n,
      });

      setCompletedRun({
        game: meta,
        seed: instance.seed,
        result: {
          solved,
          score,
          moves: totalPlacements,
          timeMs: Math.round(elapsedMs),
          inputs: finalQueens,
        },
        trace,
        rank,
        renderReveal: (ctx, w, h, frame) => {
          const v = frame.visual as {
            n: number;
            algoQueens: QueenPos[];
            conflict: QueenPos | null;
            playerQueens: QueenPos[];
          };
          renderQueensBoard(ctx, w, h, v.n, v.playerQueens, [], readThemePalette(), v.algoQueens, v.conflict);
        },
      });

      onReveal();
    },
    [category, difficulty, instance, meta, mode, nickname, onReveal, sessionId, setCompletedRun, setSessionId],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderQueensBoard(ctx, CANVAS_W, CANVAS_H, instance.n, queens, findConflicts(queens), readThemePalette(), undefined, null, cursor);
  }, [instance, queens, cursor]);

  const toggleSquare = useCallback(
    (row: number, col: number, elapsedMs: number) => {
      if (pausedRef.current || finishedRef.current) return;
      if (row < 0 || row >= instance.n || col < 0 || col >= instance.n) return;

      const existingIdx = queens.findIndex((q) => q.row === row && q.col === col);
      let nextQueens: QueenPos[];
      let nextPlacements = placements;
      if (existingIdx >= 0) {
        nextQueens = queens.filter((_, i) => i !== existingIdx);
      } else if (queens.length < instance.n) {
        nextQueens = [...queens, { row, col }];
        nextPlacements = placements + 1;
        setPlacements(nextPlacements);
      } else {
        return;
      }

      setQueens(nextQueens);
      if (isQueensSolved(instance, nextQueens)) {
        void finishGame(true, nextQueens, nextPlacements, elapsedMs);
      }
    },
    [finishGame, instance, placements, queens],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || finishedRef.current) return;
      if (e.key === 'ArrowUp' || e.key === 'w') {
        e.preventDefault();
        setCursor((c) => ({ ...c, row: Math.max(0, c.row - 1) }));
      } else if (e.key === 'ArrowDown' || e.key === 's') {
        e.preventDefault();
        setCursor((c) => ({ ...c, row: Math.min(instance.n - 1, c.row + 1) }));
      } else if (e.key === 'ArrowLeft' || e.key === 'a') {
        e.preventDefault();
        setCursor((c) => ({ ...c, col: Math.max(0, c.col - 1) }));
      } else if (e.key === 'ArrowRight' || e.key === 'd') {
        e.preventDefault();
        setCursor((c) => ({ ...c, col: Math.min(instance.n - 1, c.col + 1) }));
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        toggleSquare(cursor.row, cursor.col, elapsedRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cursor, instance.n, toggleSquare]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>, paused: boolean, elapsedMs: number) => {
    if (paused || finishedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const size = Math.floor(Math.min(CANVAS_W - 48, CANVAS_H - 48) / instance.n);
    const ox = Math.floor((CANVAS_W - size * instance.n) / 2);
    const oy = Math.floor((CANVAS_H - size * instance.n) / 2);

    const col = Math.floor((cx - ox) / size);
    const row = Math.floor((cy - oy) / size);
    if (row < 0 || row >= instance.n || col < 0 || col >= instance.n) return;
    setCursor({ row, col });
    toggleSquare(row, col, elapsedMs);
  };

  return (
    <GameShell
      meta={meta}
      statLabel="Queens"
      statValue={`${queens.length}/${instance.n}`}
      controlsHint={<>Click squares · <Keycap>P</Keycap> pause</>}
      finished={finished}
      onTimeout={(ms) => void finishGame(false, queens, placements, ms)}
      onGiveUp={(ms) => void finishGame(false, queens, placements, ms)}
      onRestart={() => {
        const nextSeed = seed + 1;
        finishedRef.current = false;
        setFinished(false);
        setSeed(nextSeed);
        setInstance(generateQueens(nextSeed, difficulty));
        setQueens([]);
        setPlacements(0);
      }}
      onQuit={onQuit}
    >
      {({ paused, elapsedMs }) => {
        pausedRef.current = paused;
        elapsedRef.current = elapsedMs;
        return (
          <Card>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-md)' }}>
              {instance.requireAllQuadrants && (
                <span className="ui-pin-overlay-pill" style={{ background: 'var(--algo-fill)', color: 'var(--accent-purple)' }}>
                  Brainiac rule: Place at least 1 queen in every 4×4 corner quadrant.
                </span>
              )}
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                onClick={(e) => handleCanvasClick(e, paused, elapsedMs)}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxWidth: 'min(760px, calc((100vh - 245px) * 800 / 520))',
                  maxHeight: 'calc(100vh - 245px)',
                  aspectRatio: '800 / 520',
                  cursor: 'pointer',
                  borderRadius: 'var(--r-md)',
                }}
              />
            </div>
          </Card>
        );
      }}
    </GameShell>
  );
}
