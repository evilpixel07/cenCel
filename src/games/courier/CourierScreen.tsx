import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { computeScore } from '@/games/shared/scoring';
import { GameShell } from '@/games/shared/GameShell';
import { createSession, submitScore } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { useRunStore } from '@/state/run';
import { Button, Card, Keycap } from '@/shell/ui/components';
import { readThemePalette } from '@/games/maze/render';
import {
  buildCourierRevealTrace,
  generateCourier,
  renderCourierMap,
  solveCourierBitmaskDP,
  tourLength,
  type CityNode,
} from './engine';

const CANVAS_W = 800;
const CANVAS_H = 500;

export function CourierScreen({
  onReveal,
  onQuit,
}: {
  onReveal: () => void;
  onQuit: () => void;
}) {
  const meta = GAMES_BY_ID.courier;
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const mode = useSessionStore((s) => s.mode);
  const difficulty = useSessionStore((s) => s.difficulty);
  const sessionId = useSessionStore((s) => s.sessionId);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setCompletedRun = useRunStore((s) => s.setCompletedRun);

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState(() => generateCourier(seed, difficulty));
  const [tour, setTour] = useState<number[]>([0]);
  const [finished, setFinished] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishedRef = useRef(false);

  const isComplete = tour.length === instance.cities.length;
  const currentDist = isComplete ? tourLength(instance.dist, tour) : 0;

  const finishGame = useCallback(
    async (solved: boolean, finalTour: number[], elapsedMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);

      const optimal = solveCourierBitmaskDP(instance).optimalDistance;
      const playerDist =
        finalTour.length === instance.cities.length ? tourLength(instance.dist, finalTour) : 0;
      const eff = playerDist > 0 ? optimal / Math.max(playerDist, optimal) : 0;
      const score = computeScore({
        solved,
        difficulty,
        efficiencyFactor: eff,
        elapsedMs,
        timeLimitMs: meta.timeLimitMs[difficulty],
      });

      const trace = buildCourierRevealTrace(instance, finalTour, playerDist, elapsedMs);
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
        gameId: 'courier',
        difficulty,
        score,
        solved,
        moves: finalTour.length,
        timeMs: Math.round(elapsedMs),
        optimal,
      });

      setCompletedRun({
        game: meta,
        seed: instance.seed,
        result: {
          solved,
          score,
          moves: playerDist,
          timeMs: Math.round(elapsedMs),
          inputs: finalTour,
        },
        trace,
        rank,
        renderReveal: (ctx, w, h, frame) => {
          const v = frame.visual as {
            cities: CityNode[];
            playerTour: number[];
            algoTour: number[];
          };
          renderCourierMap(ctx, w, h, v.cities, v.playerTour, v.algoTour, readThemePalette());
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
    renderCourierMap(ctx, CANVAS_W, CANVAS_H, instance.cities, tour);
  }, [instance.cities, tour]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>, paused: boolean) => {
    if (paused || finishedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const cy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    for (const city of instance.cities) {
      if (Math.hypot(cx - city.x, cy - city.y) <= 24) {
        if (city.id === 0) return;
        if (tour.includes(city.id)) {
          const idx = tour.indexOf(city.id);
          setTour(tour.slice(0, idx));
        } else {
          setTour([...tour, city.id]);
        }
        return;
      }
    }
  };

  return (
    <GameShell
      meta={meta}
      statLabel="CITIES"
      statValue={`${tour.length}/${instance.cities.length}`}
      controlsHint={<>Click cities in loop order · <Keycap>P</Keycap> pause</>}
      finished={finished}
      onTimeout={(ms) => void finishGame(false, tour, ms)}
      onGiveUp={(ms) => void finishGame(false, tour, ms)}
      onRestart={() => {
        const nextSeed = seed + 1;
        finishedRef.current = false;
        setFinished(false);
        setSeed(nextSeed);
        setInstance(generateCourier(nextSeed, difficulty));
        setTour([0]);
      }}
      onQuit={onQuit}
    >
      {({ paused, elapsedMs }) => (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--sp-4)' }}>
            <canvas
              ref={canvasRef}
              width={CANVAS_W}
              height={CANVAS_H}
              onClick={(e) => handleCanvasClick(e, paused)}
              style={{
                width: '100%',
                maxWidth: 760,
                aspectRatio: '800 / 500',
                cursor: 'pointer',
                borderRadius: 'var(--r-sm)',
              }}
            />
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-body" style={{ color: 'var(--ink-soft)' }}>
                {isComplete ? (
                  <>Loop distance: <strong className="t-mono">{currentDist}</strong></>
                ) : (
                  'Visit all cities to close the loop back to HUB.'
                )}
              </span>
              <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
                <Button variant="secondary" onClick={() => setTour([0])} disabled={tour.length <= 1}>
                  CLEAR ROUTE
                </Button>
                <Button
                  variant="primary"
                  disabled={!isComplete}
                  onClick={() => void finishGame(true, tour, elapsedMs)}
                >
                  SUBMIT LOOP →
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}
    </GameShell>
  );
}
