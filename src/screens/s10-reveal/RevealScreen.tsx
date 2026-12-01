import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useRunStore } from '@/state/run';
import { Button, Card, PinOverlayPill, ScoreBar, StatTile, Terminal } from '@/shell/ui/components';
import '@/screens/screens.css';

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

  useEffect(() => {
    if (!currentFrame || !renderReveal || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    renderReveal(ctx, REVEAL_W, REVEAL_H, currentFrame);
  }, [currentFrame, renderReveal]);

  if (!game || !result || !trace) {
    return (
      <div className="shell-centered page-band-soft">
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)', alignItems: 'center' }}>
            <h2 className="t-heading-lg">No reveal data available</h2>
            <Button variant="primary" onClick={onContinue}>
              Continue →
            </Button>
          </div>
        </Card>
      </div>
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
    <div className="page-band-canvas" style={{ flex: 1 }}>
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
        {/* Header Bar */}
        <div className="ui-card-soft" style={{ padding: 'var(--sp-lg) var(--sp-xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-lg)', flexWrap: 'wrap' }}>
            <div>
              <h1 className="t-heading-lg">{game.revealTitle}</h1>
              <p className="t-body-sm" style={{ color: 'var(--mute)', margin: '2px 0 0' }}>
                {trace.algorithm} · {trace.complexity}
              </p>
            </div>
            <PinOverlayPill className="t-tabular">
              Step {Math.min(frameIdx + 1, totalFrames)} of {totalFrames}
            </PinOverlayPill>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="split-main-sidebar">
          {/* Left: Replay Canvas */}
          <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-sm)' }}>
                <span className="ui-pin-overlay-pill" style={{ background: 'var(--you-fill)', color: 'var(--focus-outer)' }}>
                  You · Solid Blue
                </span>
                <span className="ui-pin-overlay-pill" style={{ background: 'var(--algo-fill)', color: 'var(--accent-purple)' }}>
                  Algorithm · Dashed Purple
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
                  maxWidth: 'calc((100vh - 250px) * 1080 / 600)',
                  maxHeight: 'calc(100vh - 250px)',
                  aspectRatio: '1080 / 600',
                  border: '1px solid var(--hairline)',
                  borderRadius: 'var(--r-md)',
                  background: 'var(--canvas)',
                  margin: '0 auto',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-md)', flexWrap: 'wrap' }}>
                <span className="t-body-sm" style={{ color: 'var(--body)' }}>
                  {!result.solved && frameIdx === 0
                    ? 'You left the algorithm to finish the puzzle.'
                    : currentFrame?.caption ?? ''}
                </span>
                <div style={{ display: 'flex', gap: 'var(--sp-sm)' }}>
                  {prefersReduced && !isFinished && (
                    <Button
                      variant="secondary"
                      onClick={() => setFrameIdx((f) => Math.min(totalFrames - 1, f + 1))}
                    >
                      Next step
                    </Button>
                  )}
                  {!isFinished ? (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setFrameIdx(totalFrames - 1);
                        setPlaying(false);
                      }}
                    >
                      Skip to end
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setFrameIdx(0);
                        setPlaying(!prefersReduced);
                      }}
                    >
                      Replay trace
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>

          {/* Right: Editorial Trace + Metrics */}
          <Card soft>
            <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 'var(--sp-lg)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
                <Terminal
                  instant
                  prompt={`${trace.algorithm} · ${trace.complexity}`}
                  lines={[
                    currentFrame?.caption ?? '',
                    `Optimal: ${trace.optimal.primary} ${trace.optimal.label}`,
                    `Your run: ${result.solved ? `${trace.player.primary} ${trace.player.label}` : 'not solved'}`,
                  ]}
                />

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-md)' }}>
                  <StatTile label={`Your ${trace.player.label}`} value={result.solved ? trace.player.primary : '—'} />
                  <StatTile label={`Optimal (${trace.algorithm})`} value={trace.optimal.primary} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-sm)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: 'var(--focus-outer)' }}>
                    <span>Your efficiency</span>
                    <span className="t-tabular">{result.solved ? `${Math.round(effRatio * 100)}%` : '0%'}</span>
                  </div>
                  <ScoreBar who="you" ratio={result.solved ? effRatio : 0} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700, color: 'var(--accent-purple)', marginTop: 'var(--sp-xs)' }}>
                    <span>Optimal benchmark</span>
                    <span>100%</span>
                  </div>
                  <ScoreBar who="algo" ratio={1} />

                  {result.solved && (
                    <span className="t-body-sm" style={{ color: 'var(--mute)', marginTop: 'var(--sp-xs)' }}>
                      Optimality gap: +{gap} {trace.optimal.label}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    background: 'var(--canvas)',
                    borderRadius: 'var(--r-md)',
                    padding: 'var(--sp-lg)',
                    border: '1px solid var(--hairline)',
                  }}
                >
                  <p className="t-body-strong" style={{ margin: 0, color: 'var(--ink)' }}>
                    {trace.captionLine}
                  </p>
                </div>
              </div>

              <Button variant="primary" onClick={onContinue} style={{ width: '100%' }}>
                Continue →
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
