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
    <div style={{ width: '100%', maxWidth: 'min(1400px, 96vw)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
      <div className="ui-card" style={{ padding: 'var(--sp-3) var(--sp-5)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <div>
            <h1 className="t-h2" style={{ fontSize: 22, lineHeight: '28px' }}>{meta.name}</h1>
            <p className="t-caption" style={{ color: 'var(--ink-muted)', margin: 0, fontSize: 13 }}>
              {meta.tagline} · {controlsHint}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-5)' }}>
            <div style={{ textAlign: 'right' }}>
              <div className="t-micro" style={{ color: 'var(--ink-muted)' }}>{statLabel}</div>
              <div className="t-mono-lg" style={{ fontSize: 20, lineHeight: '26px' }}>{statValue}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="t-micro" style={{ color: 'var(--ink-muted)' }}>TIME</div>
              <Timer remainingMs={Math.max(0, timeLimitMs - elapsedMs)} totalMs={timeLimitMs} />
            </div>
            <Button variant="secondary" style={{ height: 42, padding: '0 16px' }} onClick={() => setPaused(true)}>
              ⏸
            </Button>
            <Button variant="danger" style={{ height: 42, padding: '0 18px' }} onClick={() => setConfirmGiveUp(true)}>
              {COPY.hud.giveUp}
            </Button>
          </div>
        </div>
      </div>

      {children({ paused: effectivePaused, elapsedMs })}

      {paused && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 55,
          }}
        >
          <Window title={COPY.hud.paused} onClose={() => setPaused(false)} width={440}>
            {!confirmQuit ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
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
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                <h3 className="t-h3">LEAVE THIS GAME?</h3>
                <p className="t-body" style={{ color: 'var(--ink-soft)', margin: 0 }}>
                  Your run will not be scored.
                </p>
                <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end' }}>
                  <Button variant="secondary" onClick={() => setConfirmQuit(false)}>
                    STAY
                  </Button>
                  <Button variant="danger" confirm onClick={onQuit}>
                    QUIT
                  </Button>
                </div>
              </div>
            )}
          </Window>
        </div>
      )}

      {confirmGiveUp && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 55,
          }}
        >
          <Window title="GIVE UP?" onClose={() => setConfirmGiveUp(false)} width={440}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <p className="t-body" style={{ color: 'var(--ink-soft)', margin: 0 }}>
                The machine will finish it for you.
              </p>
              <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => setConfirmGiveUp(false)}>
                  KEEP PLAYING
                </Button>
                <Button
                  variant="danger"
                  confirm
                  onClick={() => {
                    setConfirmGiveUp(false);
                    onGiveUp(elapsedRef.current);
                  }}
                >
                  SHOW ME
                </Button>
              </div>
            </div>
          </Window>
        </div>
      )}
    </div>
  );
}
