import { useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { finishGauntlet } from '@/data/api';
import { GAUNTLET_ORDER, useSessionStore } from '@/state/session';
import type { ScreenRoute } from '@/shell/Router';
import { Button, Card, StatTile } from '@/shell/ui/components';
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

  const nextRoundIdx = Math.min(4, gauntletRound); // 0-indexed next game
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
    <Card>
      <div style={{ width: 640, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
              THE BRAINIAC GAUNTLET
            </span>
            <h1 className="t-h1">round {gauntletRound} / 5 complete</h1>
          </div>
          <StatTile label="RUNNING TOTAL" value={runningTotal} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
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
                  padding: 'var(--sp-3) var(--sp-4)',
                  borderRadius: 'var(--r-md)',
                  border: `1px solid ${isNext ? 'var(--brand-strong)' : 'var(--border)'}`,
                  background: entry
                    ? 'var(--you-fill)'
                    : isNext
                      ? 'var(--brand-fill)'
                      : 'var(--surface-alt)',
                }}
              >
                <span className="t-body-strong">
                  {idx + 1}. {g.name}
                </span>
                <span className="t-mono" style={{ fontWeight: 700 }}>
                  {entry ? `${entry.score} pts` : isNext ? 'UP NEXT' : 'PENDING'}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Button variant="danger" onClick={() => setConfirmQuit(true)}>
            QUIT GAUNTLET
          </Button>
          <Button variant="primary" onClick={handleContinue}>
            CONTINUE ({countdown}s) →
          </Button>
        </div>
      </div>

      {confirmQuit && (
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
          <Window title="QUIT THE GAUNTLET?" onClose={() => setConfirmQuit(false)} width={440}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <p className="t-body" style={{ color: 'var(--ink-soft)', margin: 0 }}>
                Your total so far is recorded as a partial run.
              </p>
              <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => setConfirmQuit(false)}>
                  KEEP GOING
                </Button>
                <Button variant="danger" confirm onClick={() => void handleConfirmQuit()}>
                  QUIT ANYWAY
                </Button>
              </div>
            </div>
          </Window>
        </div>
      )}
    </Card>
  );
}
