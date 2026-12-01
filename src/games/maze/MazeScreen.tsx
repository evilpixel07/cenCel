import { useCallback, useEffect, useRef, useState } from 'react';
import { COPY } from '@/content/copy';
import { GAMES_BY_ID } from '@/games/index';
import { generateMaze } from './generate';
import { buildMazeRevealTrace, solveMazeOptimal } from './solve';
import { readThemePalette, renderMazeGameplay, renderMazeRevealCanvas } from './render';
import { DIR_E, DIR_N, DIR_S, DIR_W, type CellCoord, type MazeInstance } from './types';
import { computeScore } from '@/games/shared/scoring';
import { createSession, submitScore } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { useRunStore } from '@/state/run';
import { Button, Card, Keycap, Timer } from '@/shell/ui/components';
import { Window } from '@/shell/Window';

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
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const mode = useSessionStore((s) => s.mode);
  const difficulty = useSessionStore((s) => s.difficulty);
  const sessionId = useSessionStore((s) => s.sessionId);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setPausedGlobal = useSessionStore((s) => s.setPaused);
  const setCompletedRun = useRunStore((s) => s.setCompletedRun);

  const timeLimitMs = meta.timeLimitMs[difficulty];

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState<MazeInstance>(() => generateMaze(seed, difficulty));
  const [playerPos, setPlayerPos] = useState<CellCoord>(instance.start);
  const [trail, setTrail] = useState<CellCoord[]>([instance.start]);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishedRef = useRef(false);
  const lastTickRef = useRef<number>(performance.now());
  const trailRef = useRef<CellCoord[]>(trail);
  const elapsedRef = useRef<number>(elapsedMs);
  trailRef.current = trail;
  elapsedRef.current = elapsedMs;

  const finishGame = useCallback(
    async (solved: boolean, finalTrail: CellCoord[], finalElapsedMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setPausedGlobal(false);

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
      const result = {
        solved,
        score,
        moves: playerSteps,
        timeMs: Math.round(finalElapsedMs),
        inputs: finalTrail,
      };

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
        gameId: 'maze',
        difficulty,
        score,
        solved,
        moves: playerSteps,
        timeMs: Math.round(finalElapsedMs),
        optimal,
      });

      setCompletedRun({
        game: meta,
        seed: instance.seed,
        result,
        trace,
        rank,
        renderReveal: (ctx, w, h, frame) => {
          const pal = readThemePalette();
          renderMazeRevealCanvas(
            ctx,
            w,
            h,
            frame.visual as Parameters<typeof renderMazeRevealCanvas>[3],
            pal,
          );
        },
      });

      onReveal();
    },
    [
      category,
      difficulty,
      instance,
      meta,
      mode,
      nickname,
      onReveal,
      sessionId,
      setCompletedRun,
      setPausedGlobal,
      setSessionId,
      timeLimitMs,
    ],
  );

  // Sync global pause flag + pause on window blur (FR-011)
  useEffect(() => {
    setPausedGlobal(paused || confirmGiveUp);
    const onBlur = () => setPaused(true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      setPausedGlobal(false);
    };
  }, [paused, confirmGiveUp, setPausedGlobal]);

  // Pause-safe monotonic timer loop
  useEffect(() => {
    lastTickRef.current = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;

      if (!paused && !confirmGiveUp && !finishedRef.current) {
        const next = elapsedRef.current + dt;
        if (next >= timeLimitMs) {
          elapsedRef.current = timeLimitMs;
          setElapsedMs(timeLimitMs);
          void finishGame(false, trailRef.current, timeLimitMs);
          return;
        }
        elapsedRef.current = next;
        setElapsedMs(next);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, confirmGiveUp, timeLimitMs, finishGame]);

  // Render Canvas 2D
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const palette = readThemePalette();
    renderMazeGameplay(ctx, CANVAS_W, CANVAS_H, instance, playerPos, trail, palette);
  }, [instance, playerPos, trail]);

  const tryMove = useCallback(
    (dx: number, dy: number) => {
      if (paused || confirmGiveUp || finishedRef.current) return;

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
    [paused, confirmGiveUp, instance, playerPos, trail, finishGame],
  );

  // Keyboard controls (Arrows / WASD / P / Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        if (confirmGiveUp) {
          setConfirmGiveUp(false);
        } else {
          setPaused((p) => !p);
          setConfirmQuit(false);
        }
        return;
      }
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
  }, [tryMove, confirmGiveUp]);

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

  const handleRestart = () => {
    const nextSeed = seed + 1;
    const nextInst = generateMaze(nextSeed, difficulty);
    finishedRef.current = false;
    elapsedRef.current = 0;
    setSeed(nextSeed);
    setInstance(nextInst);
    setPlayerPos(nextInst.start);
    setTrail([nextInst.start]);
    setElapsedMs(0);
    setPaused(false);
    setConfirmQuit(false);
  };

  return (
    <div
      style={{
        width: '100%',
        maxWidth: 'min(1280px, 96vw)',
        margin: '0 auto',
        padding: 'var(--sp-lg)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--sp-lg)',
      }}
    >
      {/* Shared HUD */}
      <div className="ui-card-soft" style={{ padding: 'var(--sp-lg) var(--sp-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-lg)', flexWrap: 'wrap' }}>
          <div>
            <h1 className="t-heading-lg">{meta.name}</h1>
            <p className="t-body-sm" style={{ color: 'var(--mute)', margin: '2px 0 0' }}>
              {meta.tagline} · <Keycap>WASD</Keycap> / <Keycap>Arrows</Keycap> or click adjacent cell
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-xl)', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'right' }}>
              <div className="t-caption-md" style={{ color: 'var(--mute)' }}>Steps</div>
              <div className="t-heading-lg t-tabular">{Math.max(0, trail.length - 1)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="t-caption-md" style={{ color: 'var(--mute)' }}>Time left</div>
              <Timer remainingMs={Math.max(0, timeLimitMs - elapsedMs)} totalMs={timeLimitMs} />
            </div>
            <div style={{ display: 'flex', gap: 'var(--sp-sm)' }}>
              <Button variant="secondary" onClick={() => setPaused(true)}>
                Pause
              </Button>
              <Button variant="danger" onClick={() => setConfirmGiveUp(true)}>
                {COPY.hud.giveUp}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Canvas Playfield */}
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

      {/* Pause Overlay */}
      {paused && (
        <div className="ui-modal-scrim">
          <Window title={COPY.hud.paused} onClose={() => setPaused(false)} width={440}>
            {!confirmQuit ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
                <Button variant="primary" onClick={() => setPaused(false)}>
                  {COPY.hud.resume}
                </Button>
                <Button variant="secondary" onClick={handleRestart}>
                  {COPY.hud.restart}
                </Button>
                <Button variant="danger" onClick={() => setConfirmQuit(true)}>
                  {COPY.hud.quit}
                </Button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
                <h3 className="t-heading-md">Leave this game?</h3>
                <p className="t-body-md" style={{ margin: 0 }}>
                  Your run will not be scored.
                </p>
                <div style={{ display: 'flex', gap: 'var(--sp-md)', justifyContent: 'flex-end' }}>
                  <Button variant="secondary" onClick={() => setConfirmQuit(false)}>
                    Stay
                  </Button>
                  <Button variant="danger" confirm onClick={onQuit}>
                    Quit
                  </Button>
                </div>
              </div>
            )}
          </Window>
        </div>
      )}

      {/* Give Up Confirm */}
      {confirmGiveUp && (
        <div className="ui-modal-scrim">
          <Window title="Give up?" onClose={() => setConfirmGiveUp(false)} width={440}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
              <p className="t-body-md" style={{ margin: 0 }}>
                The algorithm will finish the maze and reveal its optimal shortest path.
              </p>
              <div style={{ display: 'flex', gap: 'var(--sp-md)', justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => setConfirmGiveUp(false)}>
                  Keep playing
                </Button>
                <Button
                  variant="danger"
                  confirm
                  onClick={() => {
                    setConfirmGiveUp(false);
                    void finishGame(false, trail, elapsedMs);
                  }}
                >
                  Show me
                </Button>
              </div>
            </div>
          </Window>
        </div>
      )}
    </div>
  );
}
