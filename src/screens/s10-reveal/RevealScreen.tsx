import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useRunStore } from '@/state/run';
import { Button, Card, ScoreBar, StatTile, Terminal } from '@/shell/ui/components';

const REVEAL_W = 1080;
const REVEAL_H = 600;

export function RevealScreen({ onContinue }: { onContinue: () => void }) {
  const game = useRunStore((s) => s.game);
  const result = useRunStore((s) => s.result);
  const trace = useRunStore((s) => s.trace);
  const renderReveal = useRunStore((s) => s.renderReveal);

  const prefersReduced = useReducedMotion();
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(() => !prefersReduced);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (prefersReduced) {
      setPlaying(false);
    }
  }, [prefersReduced]);

  const totalFrames = trace?.frames.length ?? 0;
  const currentFrame = trace?.frames[Math.min(frameIdx, Math.max(0, totalFrames - 1))];
  const isFinished = totalFrames > 0 && frameIdx >= totalFrames - 1;

  // Auto-advance frames at 0.5x speed (2x slower) for clear step-by-step viewing
  useEffect(() => {
    if (!playing || totalFrames === 0 || isFinished) return;
    const baseStepMs = Math.max(160, Math.min(350, Math.floor(10_000 / totalFrames)));
    const stepMs = baseStepMs * 2;
    const id = window.setInterval(() => {
      setFrameIdx((prev) => {
        if (prev >= totalFrames - 1) {
          setPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, stepMs);
    return () => window.clearInterval(id);
  }, [playing, totalFrames, isFinished]);

  // Draw current reveal frame
  useEffect(() => {
    if (!currentFrame || !renderReveal || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    renderReveal(ctx, REVEAL_W, REVEAL_H, currentFrame);
  }, [currentFrame, renderReveal]);

  if (!game || !result || !trace) {
    return (
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', alignItems: 'center' }}>
          <h2 className="t-h2">No Reveal Data</h2>
          <Button variant="primary" onClick={onContinue}>
            CONTINUE
          </Button>
        </div>
      </Card>
    );
  }

  const gap = trace.higherIsBetter
    ? Math.max(0, trace.optimal.primary - trace.player.primary)
    : Math.max(0, trace.player.primary - trace.optimal.primary);
  const effRatio =
    trace.higherIsBetter
      ? trace.optimal.primary > 0
        ? Math.min(1, trace.player.primary / trace.optimal.primary)
        : 0
      : trace.player.primary > 0
        ? Math.min(1, trace.optimal.primary / Math.max(trace.player.primary, trace.optimal.primary))
        : 0;

  return (
    <div style={{ width: '100%', maxWidth: 'min(1400px, 96vw)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
      {/* Header bar — mirrors GameShell's ui-card header */}
      <div className="ui-card" style={{ padding: 'var(--sp-3) var(--sp-5)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
          <div>
            <h1 className="t-h2" style={{ fontSize: 22, lineHeight: '28px' }}>{game.revealTitle}</h1>
            <p className="t-caption" style={{ color: 'var(--ink-muted)', margin: 0, fontSize: 13 }}>
              {trace.algorithm} · {trace.complexity}
            </p>
          </div>
          <span className="t-mono" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            frame {Math.min(frameIdx + 1, totalFrames)}/{totalFrames}
          </span>
        </div>
      </div>

      {/* Main content grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2.4fr 1fr', gap: 'var(--sp-4)', alignItems: 'stretch' }}>
        {/* Left: canvas */}
        <div className="ui-card" style={{ padding: 'var(--sp-3)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="t-micro" style={{ color: 'var(--you)' }}>
              ─── YOU (SOLID CYAN)
            </span>
            <span className="t-micro" style={{ color: 'var(--algo-strong)' }}>
              - - - THE ALGORITHM (DASHED GOLD)
            </span>
          </div>

          <canvas
            ref={canvasRef}
            width={REVEAL_W}
            height={REVEAL_H}
            aria-label="Algorithm vs Player Replay"
            style={{
              width: '100%',
              height: 'auto',
              maxWidth: 'calc((100vh - 165px) * 1080 / 600)',
              maxHeight: 'calc(100vh - 165px)',
              aspectRatio: '1080 / 600',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r-md)',
              background: 'var(--surface)',
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="t-caption" style={{ color: 'var(--ink-soft)' }}>
              {!result.solved && frameIdx === 0
                ? 'You left the system to finish the job.'
                : currentFrame?.caption ?? ''}
            </span>
            <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
              {prefersReduced && !isFinished && (
                <Button
                  variant="secondary"
                  onClick={() => setFrameIdx((f) => Math.min(totalFrames - 1, f + 1))}
                >
                  NEXT STEP
                </Button>
              )}
              {!isFinished ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFrameIdx(totalFrames - 1);
                    setPlaying(false);
                  }}
                >
                  ⏭ SKIP
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setFrameIdx(0);
                    setPlaying(!prefersReduced);
                  }}
                >
                  REPLAY
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Terminal + Metrics + Lesson */}
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 'var(--sp-4)' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
              <Terminal
                instant
                lines={[
                  `./solve --algo "${trace.algorithm}"`,
                  currentFrame?.caption ?? '',
                  `optimal: ${trace.optimal.primary} ${trace.optimal.label}`,
                  `you:     ${result.solved ? `${trace.player.primary} ${trace.player.label}` : 'not solved'}`,
                ]}
              />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-3)' }}>
                <StatTile label={`YOUR ${trace.player.label}`} value={result.solved ? trace.player.primary : '—'} />
                <StatTile label={`OPTIMAL (${trace.algorithm})`} value={trace.optimal.primary} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
                <ScoreBar who="you" ratio={result.solved ? effRatio : 0} />
                <ScoreBar who="algo" ratio={1} />
                {result.solved && (
                  <span className="t-caption" style={{ color: 'var(--ink-muted)' }}>
                    Optimality gap: +{gap} {trace.optimal.label}
                  </span>
                )}
              </div>

              <Card>
                <p className="t-body-strong" style={{ margin: 0, color: 'var(--ink)' }}>
                  {trace.captionLine}
                </p>
              </Card>
            </div>

            <Button variant="primary" onClick={onContinue}>
              CONTINUE →
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
