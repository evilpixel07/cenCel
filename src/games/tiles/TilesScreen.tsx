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
  buildTilesRevealTrace,
  generateTiles,
  isTilesSolved,
  renderTilesBoard,
  solveTilesIDAStar,
} from './engine';

const CANVAS_W = 800;
const CANVAS_H = 520;

export function TilesScreen({
  onReveal,
  onQuit,
}: {
  onReveal: () => void;
  onQuit: () => void;
}) {
  const meta = GAMES_BY_ID.tiles;
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const mode = useSessionStore((s) => s.mode);
  const difficulty = useSessionStore((s) => s.difficulty);
  const sessionId = useSessionStore((s) => s.sessionId);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setCompletedRun = useRunStore((s) => s.setCompletedRun);

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState(() => generateTiles(seed, difficulty));
  const [board, setBoard] = useState<number[]>(() => instance.board.slice());
  const [moves, setMoves] = useState(0);
  const [finished, setFinished] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishedRef = useRef(false);
  const elapsedRef = useRef(0);
  const pausedRef = useRef(false);

  const finishGame = useCallback(
    async (solved: boolean, totalMoves: number, elapsedMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);

      const optimal = solveTilesIDAStar(instance).optimalMoves;
      const eff = totalMoves > 0 ? optimal / Math.max(totalMoves, optimal) : 0;
      const score = computeScore({
        solved,
        difficulty,
        efficiencyFactor: eff,
        elapsedMs,
        timeLimitMs: meta.timeLimitMs[difficulty],
      });

      const trace = buildTilesRevealTrace(instance, totalMoves, elapsedMs);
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
        gameId: 'tiles',
        difficulty,
        score,
        solved,
        moves: totalMoves,
        timeMs: Math.round(elapsedMs),
        optimal,
      });

      setCompletedRun({
        game: meta,
        seed: instance.seed,
        result: {
          solved,
          score,
          moves: totalMoves,
          timeMs: Math.round(elapsedMs),
          inputs: [],
        },
        trace,
        rank,
        renderReveal: (ctx, w, h, frame) => {
          const v = frame.visual as { size: number; board: number[]; h: number };
          renderTilesBoard(ctx, w, h, v.size, v.board, readThemePalette(), v.h);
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
    renderTilesBoard(ctx, CANVAS_W, CANVAS_H, instance.size, board);
  }, [instance.size, board]);

  const slideTile = useCallback(
    (tileIdx: number) => {
      if (finishedRef.current) return;
      const blankIdx = board.indexOf(0);
      const size = instance.size;
      const tr = Math.floor(tileIdx / size);
      const tc = tileIdx % size;
      const br = Math.floor(blankIdx / size);
      const bc = blankIdx % size;

      if (Math.abs(tr - br) + Math.abs(tc - bc) !== 1) return;

      const next = board.slice();
      next[blankIdx] = next[tileIdx];
      next[tileIdx] = 0;
      const nextMoves = moves + 1;
      setBoard(next);
      setMoves(nextMoves);

      if (isTilesSolved(next)) {
        void finishGame(true, nextMoves, elapsedRef.current);
      }
    },
    [board, finishGame, instance.size, moves],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || finishedRef.current) return;
      const blank = board.indexOf(0);
      const size = instance.size;
      const br = Math.floor(blank / size);
      const bc = blank % size;
      const k = e.key.toLowerCase();

      let target = -1;
      if ((e.key === 'ArrowUp' || k === 'w') && br < size - 1) target = blank + size;
      else if ((e.key === 'ArrowDown' || k === 's') && br > 0) target = blank - size;
      else if ((e.key === 'ArrowLeft' || k === 'a') && bc < size - 1) target = blank + 1;
      else if ((e.key === 'ArrowRight' || k === 'd') && bc > 0) target = blank - 1;

      if (target >= 0) {
        e.preventDefault();
        slideTile(target);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board, instance.size, slideTile]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>, paused: boolean) => {
    if (paused || finishedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const size = instance.size;
    const cell = Math.floor(Math.min(CANVAS_W - 60, CANVAS_H - 60) / size);
    const ox = Math.floor((CANVAS_W - cell * size) / 2);
    const oy = Math.floor((CANVAS_H - cell * size) / 2);

    const col = Math.floor((cx - ox) / cell);
    const row = Math.floor((cy - oy) / cell);
    if (row < 0 || row >= size || col < 0 || col >= size) return;
    slideTile(row * size + col);
  };

  return (
    <GameShell
      meta={meta}
      statLabel="MOVES"
      statValue={moves}
      controlsHint={<><Keycap>WASD</Keycap> / Click tile · <Keycap>P</Keycap> pause</>}
      finished={finished}
      onTimeout={(ms) => void finishGame(false, moves, ms)}
      onGiveUp={(ms) => void finishGame(false, moves, ms)}
      onRestart={() => {
        const nextSeed = seed + 1;
        const nextInst = generateTiles(nextSeed, difficulty);
        finishedRef.current = false;
        setFinished(false);
        setSeed(nextSeed);
        setInstance(nextInst);
        setBoard(nextInst.board.slice());
        setMoves(0);
      }}
      onQuit={onQuit}
    >
      {({ paused, elapsedMs }) => {
        elapsedRef.current = elapsedMs;
        pausedRef.current = paused;
        return (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                onClick={(e) => handleCanvasClick(e, paused)}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxWidth: 'min(760px, calc((100vh - 205px) * 800 / 520))',
                  maxHeight: 'calc(100vh - 205px)',
                  aspectRatio: '800 / 520',
                  cursor: 'pointer',
                  borderRadius: 'var(--r-sm)',
                }}
              />
            </div>
          </Card>
        );
      }}
    </GameShell>
  );
}
