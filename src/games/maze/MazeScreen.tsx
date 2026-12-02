import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { GameShell } from '@/games/shared/GameShell';
import { computeScore } from '@/games/shared/scoring';
import { submitGameRun } from '@/games/shared/submitRun';
import { Card, Keycap } from '@/shell/ui/components';
import { useSessionStore } from '@/state/session';
import { generateMaze } from './generate';
import { readThemePalette, renderMazeGameplay, renderMazeRevealCanvas } from './render';
import { buildMazeRevealTrace, solveMazeOptimal } from './solve';
import { DIR_E, DIR_N, DIR_S, DIR_W, type CellCoord, type MazeInstance } from './types';

const CANVAS_W = 1280;
const CANVAS_H = 720;

export function MazeScreen({
  onReveal,
  onQuit,
}: {
  onReveal: () => void;
  onQuit: () => void;
}) {
  const meta = GAMES_BY_ID.maze;
  const difficulty = useSessionStore((s) => s.difficulty);
  const timeLimitMs = meta.timeLimitMs[difficulty];

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState<MazeInstance>(() => generateMaze(seed, difficulty));
  const [playerPos, setPlayerPos] = useState<CellCoord>(instance.start);
  const [trail, setTrail] = useState<CellCoord[]>([instance.start]);
  const [finished, setFinished] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  const elapsedRef = useRef(0);

  const finishGame = useCallback(
    async (solved: boolean, finalTrail: CellCoord[], finalElapsedMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);

      const optimal = solveMazeOptimal(instance).optimalSteps;
      const playerSteps = Math.max(0, finalTrail.length - 1);
      const eff = playerSteps > 0 ? optimal / Math.max(playerSteps, optimal) : 0;

      const score = computeScore({
        solved,
        difficulty,
        efficiencyFactor: eff,
        elapsedMs: finalElapsedMs,
        timeLimitMs,
      });

      const trace = buildMazeRevealTrace(instance, finalTrail, finalElapsedMs);

      await submitGameRun({
        game: meta,
        seed: instance.seed,
        result: {
          solved,
          score,
          moves: playerSteps,
          timeMs: Math.round(finalElapsedMs),
          inputs: finalTrail,
        },
        optimal,
        trace,
        renderReveal: (ctx, w, h, frame) => {
          renderMazeRevealCanvas(
            ctx,
            w,
            h,
            frame.visual as Parameters<typeof renderMazeRevealCanvas>[3],
            readThemePalette(),
          );
        },
        onReveal,
      });
    },
    [difficulty, instance, meta, onReveal, timeLimitMs],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderMazeGameplay(ctx, CANVAS_W, CANVAS_H, instance, playerPos, trail, readThemePalette());
  }, [instance, playerPos, trail]);

  const tryMove = useCallback(
    (dx: number, dy: number) => {
      if (pausedRef.current || finishedRef.current) return;

      const mask = instance.cells[playerPos.y * instance.width + playerPos.x];
      const allowed =
        (dx === 0 && dy === -1 && (mask & DIR_N) !== 0) ||
        (dx === 1 && dy === 0 && (mask & DIR_E) !== 0) ||
        (dx === 0 && dy === 1 && (mask & DIR_S) !== 0) ||
        (dx === -1 && dy === 0 && (mask & DIR_W) !== 0);

      if (!allowed) return;

      const nextPos = { x: playerPos.x + dx, y: playerPos.y + dy };
      const nextTrail = [...trail, nextPos];
      setPlayerPos(nextPos);
      setTrail(nextTrail);

      if (nextPos.x === instance.exit.x && nextPos.y === instance.exit.y) {
        void finishGame(true, nextTrail, elapsedRef.current);
      }
    },
    [instance, playerPos, trail, finishGame],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current || finishedRef.current) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        tryMove(0, -1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        tryMove(1, 0);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        tryMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        tryMove(-1, 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tryMove]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    const pad = 28;
    const cellSize = Math.floor(
      Math.min((CANVAS_W - pad * 2) / instance.width, (CANVAS_H - pad * 2) / instance.height),
    );
    const offsetX = Math.floor((CANVAS_W - cellSize * instance.width) / 2);
    const offsetY = Math.floor((CANVAS_H - cellSize * instance.height) / 2);

    const gx = Math.floor((cx - offsetX) / cellSize);
    const gy = Math.floor((cy - offsetY) / cellSize);
    const dx = gx - playerPos.x;
    const dy = gy - playerPos.y;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      tryMove(dx, dy);
    }
  };

  return (
    <GameShell
      meta={meta}
      statLabel="Steps"
      statValue={Math.max(0, trail.length - 1)}
      controlsHint={<><Keycap>WASD</Keycap> / <Keycap>Arrows</Keycap> · <Keycap>P</Keycap> pause</>}
      finished={finished}
      onTimeout={(ms) => void finishGame(false, trail, ms)}
      onGiveUp={(ms) => void finishGame(false, trail, ms)}
      onRestart={() => {
        const nextSeed = seed + 1;
        const nextInst = generateMaze(nextSeed, difficulty);
        finishedRef.current = false;
        setFinished(false);
        setSeed(nextSeed);
        setInstance(nextInst);
        setPlayerPos(nextInst.start);
        setTrail([nextInst.start]);
      }}
      onQuit={onQuit}
    >
      {({ paused, elapsedMs }) => {
        pausedRef.current = paused;
        elapsedRef.current = elapsedMs;
        return (
          <Card>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <canvas
                ref={canvasRef}
                width={CANVAS_W}
                height={CANVAS_H}
                onClick={handleCanvasClick}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxWidth: 'min(960px, calc((100vh - 230px) * 16 / 9))',
                  maxHeight: 'calc(100vh - 230px)',
                  aspectRatio: '16 / 9',
                  borderRadius: 'var(--r-md)',
                  cursor: 'pointer',
                }}
              />
            </div>
          </Card>
        );
      }}
    </GameShell>
  );
}
