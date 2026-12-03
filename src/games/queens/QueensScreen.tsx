import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { computeScore } from '@/games/shared/scoring';
import { GameShell } from '@/games/shared/GameShell';
import { submitGameRun } from '@/games/shared/submitRun';
import { useSessionStore } from '@/state/session';
import { useToastStore } from '@/shell/Toast';
import { Button, Card, Keycap, PinOverlayPill } from '@/shell/ui/components';
import { readThemePalette } from '@/games/maze/render';
import {
  buildQueensRevealTrace,
  findConflicts,
  generateQueens,
  isQueensSolved,
  renderQueensBoard,
  solveQueensBacktrack,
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
  const difficulty = useSessionStore((s) => s.difficulty);
  const pushToast = useToastStore((s) => s.push);

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState(() => generateQueens(seed, difficulty));
  const [queens, setQueens] = useState<QueenPos[]>([]);
  const [dots, setDots] = useState<QueenPos[]>([]);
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

      const solverRun = solveQueensBacktrack(instance);
      const optimalPlacements = solverRun.placements;
      const eff = optimalPlacements / Math.max(totalPlacements, optimalPlacements);
      const score = computeScore({
        solved,
        difficulty,
        efficiencyFactor: eff,
        elapsedMs,
        timeLimitMs: meta.timeLimitMs[difficulty],
      });

      const trace = buildQueensRevealTrace(
        instance,
        finalQueens,
        totalPlacements,
        elapsedMs,
        solverRun,
      );
      await submitGameRun({
        game: meta,
        seed: instance.seed,
        result: {
          solved,
          score,
          moves: totalPlacements,
          timeMs: Math.round(elapsedMs),
          inputs: finalQueens,
        },
        optimal: optimalPlacements,
        trace,
        renderReveal: (ctx, w, h, frame) => {
          const v = frame.visual as {
            n: number;
            regions?: number[];
            algoQueens: QueenPos[];
            conflict: QueenPos | null;
            playerQueens: QueenPos[];
          };
          renderQueensBoard(
            ctx,
            w,
            h,
            v.n,
            v.playerQueens,
            [],
            readThemePalette(),
            v.algoQueens,
            v.conflict,
            null,
            v.regions,
          );
        },
        onReveal,
      });
    },
    [difficulty, instance, meta, onReveal],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderQueensBoard(
      ctx,
      CANVAS_W,
      CANVAS_H,
      instance.n,
      queens,
      findConflicts(queens, instance.regions, instance.n),
      readThemePalette(),
      undefined,
      null,
      cursor,
      instance.regions,
      dots,
    );
  }, [instance, queens, dots, cursor]);

  const toggleDot = useCallback(
    (row: number, col: number) => {
      if (pausedRef.current || finishedRef.current) return;
      if (row < 0 || row >= instance.n || col < 0 || col >= instance.n) return;
      if (queens.some((q) => q.row === row && q.col === col)) return;

      setDots((prev) => {
        const exists = prev.some((d) => d.row === row && d.col === col);
        return exists
          ? prev.filter((d) => !(d.row === row && d.col === col))
          : [...prev, { row, col }];
      });
    },
    [instance.n, queens],
  );

  // Modulo-3 tap cycle per square: 0 (empty) -> 1 (dot) -> 2 (queen) -> 0 (empty)
  const cycleSquare = useCallback(
    (row: number, col: number, elapsedMs: number) => {
      if (pausedRef.current || finishedRef.current) return;
      if (row < 0 || row >= instance.n || col < 0 || col >= instance.n) return;

      const queenIdx = queens.findIndex((q) => q.row === row && q.col === col);
      const hasDot = dots.some((d) => d.row === row && d.col === col);

      const currentState = queenIdx >= 0 ? 2 : hasDot ? 1 : 0;
      const nextState = (currentState + 1) % 3;

      if (nextState === 1) {
        setDots((prev) => [...prev, { row, col }]);
      } else if (nextState === 2) {
        if (queens.length >= instance.n) {
          setDots((prev) => prev.filter((d) => !(d.row === row && d.col === col)));
          pushToast({
            title: `All ${instance.n} queens placed`,
            body: 'Tap a queen to remove it first.',
            tone: 'warn',
          });
          return;
        }
        const nextQueens = [...queens, { row, col }];
        const nextPlacements = placements + 1;
        setDots((prev) => prev.filter((d) => !(d.row === row && d.col === col)));
        setQueens(nextQueens);
        setPlacements(nextPlacements);

        if (isQueensSolved(instance, nextQueens)) {
          void finishGame(true, nextQueens, nextPlacements, elapsedMs);
        }
      } else {
        setQueens((prev) => prev.filter((_, i) => i !== queenIdx));
      }
    },
    [dots, finishGame, instance, placements, pushToast, queens],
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
        cycleSquare(cursor.row, cursor.col, elapsedRef.current);
      } else if (e.key === 'x' || e.key === 'X') {
        e.preventDefault();
        toggleDot(cursor.row, cursor.col);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cursor, cycleSquare, instance.n, toggleDot]);

  const getSquareFromEvent = (e: React.MouseEvent<HTMLCanvasElement>): QueenPos | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const size = Math.floor(Math.min(CANVAS_W - 48, CANVAS_H - 48) / instance.n);
    const ox = Math.floor((CANVAS_W - size * instance.n) / 2);
    const oy = Math.floor((CANVAS_H - size * instance.n) / 2);

    const col = Math.floor((cx - ox) / size);
    const row = Math.floor((cy - oy) / size);
    if (row < 0 || row >= instance.n || col < 0 || col >= instance.n) return null;
    return { row, col };
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>, paused: boolean, elapsedMs: number) => {
    if (paused || finishedRef.current) return;
    const sq = getSquareFromEvent(e);
    if (!sq) return;
    setCursor(sq);
    cycleSquare(sq.row, sq.col, elapsedMs);
  };

  const handleCanvasRightClick = (e: React.MouseEvent<HTMLCanvasElement>, paused: boolean) => {
    e.preventDefault();
    if (paused || finishedRef.current) return;
    const sq = getSquareFromEvent(e);
    if (!sq) return;
    setCursor(sq);
    toggleDot(sq.row, sq.col);
  };

  return (
    <GameShell
      meta={meta}
      statLabel="Queens"
      statValue={`${queens.length}/${instance.n}`}
      controlsHint={<>Tap square: Empty → Dot → Queen · <Keycap>P</Keycap> pause</>}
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
        setDots([]);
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
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', maxWidth: 760, flexWrap: 'wrap', gap: 'var(--sp-sm)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-xs)', flexWrap: 'wrap' }}>
                  <PinOverlayPill style={{ background: 'var(--surface-card)' }}>
                    1st tap: • Dot
                  </PinOverlayPill>
                  <PinOverlayPill style={{ background: 'var(--you-fill)', color: 'var(--focus-outer)' }}>
                    2nd tap: ♛ Queen
                  </PinOverlayPill>
                  <PinOverlayPill style={{ background: 'var(--surface-card)' }}>
                    3rd tap: Clear
                  </PinOverlayPill>
                </div>

                {dots.length > 0 && (
                  <Button variant="ghost" onClick={() => setDots([])}>
                    Clear dots ({dots.length})
                  </Button>
                )}
              </div>

              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                onClick={(e) => handleCanvasClick(e, paused, elapsedMs)}
                onContextMenu={(e) => handleCanvasRightClick(e, paused)}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxWidth: 'min(760px, calc((100vh - 275px) * 800 / 520))',
                  maxHeight: 'calc(100vh - 275px)',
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
