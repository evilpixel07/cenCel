import { useEffect, useRef, useState, type ReactNode } from 'react';
import { COPY } from '@/content/copy';
import type { GameMeta } from '@/games/types';
import { useSessionStore } from '@/state/session';
import { Button, Timer } from '@/shell/ui/components';
import { Window } from '@/shell/Window';

interface GameShellProps {
  meta: GameMeta;
  statLabel: string;
  statValue: string | number;
  controlsHint: ReactNode;
  finished: boolean;
  onTimeout: (elapsedMs: number) => void;
  onGiveUp: (elapsedMs: number) => void;
  onRestart: () => void;
  onQuit: () => void;
  children: (ctx: { paused: boolean; elapsedMs: number }) => ReactNode;
}

export function GameShell({
  meta,
  statLabel,
  statValue,
  controlsHint,
  finished,
  onTimeout,
  onGiveUp,
  onRestart,
  onQuit,
  children,
}: GameShellProps) {
  const difficulty = useSessionStore((s) => s.difficulty);
  const setPausedGlobal = useSessionStore((s) => s.setPaused);
  const timeLimitMs = meta.timeLimitMs[difficulty];

  const [elapsedMs, setElapsedMs] = useState(0);
  const [paused, setPaused] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [confirmGiveUp, setConfirmGiveUp] = useState(false);

  const elapsedRef = useRef(0);
  const lastTickRef = useRef(performance.now());
  const timedOutRef = useRef(false);

  useEffect(() => {
    setPausedGlobal(paused || confirmGiveUp);
    const onBlur = () => setPaused(true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      setPausedGlobal(false);
    };
  }, [paused, confirmGiveUp, setPausedGlobal]);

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmGiveUp]);

  useEffect(() => {
    lastTickRef.current = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = now - lastTickRef.current;
      lastTickRef.current = now;

      if (!paused && !confirmGiveUp && !finished && !timedOutRef.current) {
        const next = elapsedRef.current + dt;
        if (next >= timeLimitMs) {
          timedOutRef.current = true;
          elapsedRef.current = timeLimitMs;
          setElapsedMs(timeLimitMs);
          onTimeout(timeLimitMs);
          return;
        }
        elapsedRef.current = next;
        setElapsedMs(next);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, confirmGiveUp, finished, timeLimitMs, onTimeout]);

  const handleRestartClick = () => {
    elapsedRef.current = 0;
    timedOutRef.current = false;
    setElapsedMs(0);
    setPaused(false);
    setConfirmQuit(false);
    onRestart();
  };

  const effectivePaused = paused || confirmGiveUp || finished;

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
      <div className="ui-card-soft" style={{ padding: 'var(--sp-lg) var(--sp-xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-lg)', flexWrap: 'wrap' }}>
          <div>
            <h1 className="t-heading-lg">{meta.name}</h1>
            <p className="t-body-sm" style={{ color: 'var(--mute)', margin: '2px 0 0' }}>
              {meta.tagline} · {controlsHint}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-xl)', flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'right' }}>
              <div className="t-caption-md" style={{ color: 'var(--mute)' }}>{statLabel}</div>
              <div className="t-heading-lg t-tabular">{statValue}</div>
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

      {children({ paused: effectivePaused, elapsedMs })}

      {paused && (
        <div className="ui-modal-scrim">
          <Window title={COPY.hud.paused} onClose={() => setPaused(false)} width={440}>
            {!confirmQuit ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
                <Button variant="primary" onClick={() => setPaused(false)}>
                  {COPY.hud.resume}
                </Button>
                <Button variant="secondary" onClick={handleRestartClick}>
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

      {confirmGiveUp && (
        <div className="ui-modal-scrim">
          <Window title="Give up?" onClose={() => setConfirmGiveUp(false)} width={440}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
              <p className="t-body-md" style={{ margin: 0 }}>
                The algorithm will finish the puzzle and reveal its optimal solution.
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
                    onGiveUp(elapsedRef.current);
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
