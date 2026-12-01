import { useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { finishGauntlet } from '@/data/api';
import { GAUNTLET_ORDER, useSessionStore } from '@/state/session';
import type { ScreenRoute } from '@/shell/Router';
import { Button, StatTile } from '@/shell/ui/components';
import { Window } from '@/shell/Window';

export function GauntletInterstitialScreen({
  onNextGame,
  onQuitRecorded,
}: {
  onNextGame: (route: ScreenRoute) => void;
  onQuitRecorded: () => void;
}) {
  const sessionId = useSessionStore((s) => s.sessionId);
  const difficulty = useSessionStore((s) => s.difficulty);
  const gauntletRound = useSessionStore((s) => s.gauntletRound);
  const gauntletScores = useSessionStore((s) => s.gauntletScores);
  const advanceGauntletRound = useSessionStore((s) => s.advanceGauntletRound);
  const setGauntletFinish = useSessionStore((s) => s.setGauntletFinish);

  const [countdown, setCountdown] = useState(5);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const navigatedRef = useRef(false);

  const nextRoundIdx = Math.min(4, gauntletRound);
  const nextGameId = GAUNTLET_ORDER[nextRoundIdx];
  const nextGame = GAMES_BY_ID[nextGameId];
  const runningTotal = gauntletScores.reduce((sum, s) => sum + s.score, 0);

  const handleContinue = () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    advanceGauntletRound();
    onNextGame(nextGame.route);
  };

  useEffect(() => {
    if (confirmQuit) return;
    if (countdown <= 0) {
      handleContinue();
      return;
    }
    const id = window.setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [countdown, confirmQuit]);

  const handleConfirmQuit = async () => {
    if (sessionId && !sessionId.startsWith('local-')) {
      const res = await finishGauntlet({
        sessionId,
        difficulty,
        partial: true,
      });
      setGauntletFinish(true, res.rank);
    } else {
      setGauntletFinish(true, null);
    }
    onQuitRecorded();
  };

  return (
    <div className="shell-centered page-band-soft">
      <div
        className="ui-modal-card"
        style={{
          width: 640,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-xl)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-lg)', flexWrap: 'wrap' }}>
          <div>
            <span className="t-body-sm-strong" style={{ color: 'var(--accent-purple)' }}>
              The Brainiac Gauntlet
            </span>
            <h1 className="t-heading-xl" style={{ marginTop: 'var(--sp-xxs)' }}>
              Round {gauntletRound} of 5 complete
            </h1>
          </div>
          <StatTile label="Running total" value={runningTotal.toLocaleString()} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-sm)' }}>
          {GAUNTLET_ORDER.map((gid, idx) => {
            const g = GAMES_BY_ID[gid];
            const entry = gauntletScores[idx];
            const isNext = idx === nextRoundIdx;
            return (
              <div
                key={gid}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  borderRadius: 'var(--r-md)',
                  border: `1px solid ${isNext ? 'var(--accent-purple)' : 'var(--hairline)'}`,
                  background: entry
                    ? 'var(--you-fill)'
                    : isNext
                      ? 'var(--algo-fill)'
                      : 'var(--surface-card)',
                }}
              >
                <span className="t-body-strong">
                  {idx + 1}. {g.name}
                </span>
                <span className="t-body-sm-strong t-tabular" style={{ color: isNext ? 'var(--accent-purple)' : 'var(--ink)' }}>
                  {entry ? `${entry.score.toLocaleString()} pts` : isNext ? 'Up next' : 'Pending'}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--sp-md)', flexWrap: 'wrap' }}>
          <Button variant="danger" onClick={() => setConfirmQuit(true)}>
            Quit gauntlet
          </Button>
          <Button variant="primary" onClick={handleContinue}>
            Continue ({countdown}s) →
          </Button>
        </div>
      </div>

      {confirmQuit && (
        <div className="ui-modal-scrim">
          <Window title="Quit the Gauntlet?" onClose={() => setConfirmQuit(false)} width={440}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
              <p className="t-body-md" style={{ margin: 0 }}>
                Your total so far is recorded as a partial run on Grand Brainiac.
              </p>
              <div style={{ display: 'flex', gap: 'var(--sp-md)', justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => setConfirmQuit(false)}>
                  Keep going
                </Button>
                <Button variant="danger" confirm onClick={() => void handleConfirmQuit()}>
                  Quit anyway
                </Button>
              </div>
            </div>
          </Window>
        </div>
      )}
    </div>
  );
}
