import { GAMES_BY_ID } from '@/games/index';
import { useRunStore } from '@/state/run';
import { useSessionStore } from '@/state/session';
import { Button, Card, StatTile } from '@/shell/ui/components';

export function ResultScreen({
  onNextPlayer,
  onSeeBoard,
}: {
  onNextPlayer: () => void;
  onSeeBoard: () => void;
}) {
  const mode = useSessionStore((s) => s.mode);
  const gauntletScores = useSessionStore((s) => s.gauntletScores);
  const gauntletPartial = useSessionStore((s) => s.gauntletPartial);
  const gauntletRank = useSessionStore((s) => s.gauntletRank);

  const game = useRunStore((s) => s.game);
  const result = useRunStore((s) => s.result);
  const trace = useRunStore((s) => s.trace);
  const rank = useRunStore((s) => s.rank);

  if (mode === 'gauntlet' && gauntletScores.length > 0) {
    const total = gauntletScores.reduce((sum, s) => sum + s.score, 0);
    const isTop10 = gauntletRank !== null && gauntletRank <= 10;

    return (
      <Card>
        <div style={{ width: 640, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)', textAlign: 'center' }}>
          <div>
            <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
              THE BRAINIAC GAUNTLET {gauntletPartial ? '· PARTIAL RUN' : '· COMPLETE'}
            </span>
            <h1 className="t-display" style={{ fontSize: 44, lineHeight: '52px', color: 'var(--ink)', marginTop: 'var(--sp-2)' }}>
              GAUNTLET TOTAL: {total}
            </h1>
          </div>

          <div
            style={{
              padding: 'var(--sp-3) var(--sp-5)',
              borderRadius: 'var(--r-pill)',
              background: isTop10 ? 'var(--algo-fill)' : 'var(--surface-alt)',
              color: isTop10 ? 'var(--algo-strong)' : 'var(--ink-muted)',
              alignSelf: 'center',
            }}
          >
            <span className="t-body-strong">
              {isTop10 ? `YOU ARE #${gauntletRank} ON GRAND BRAINIAC` : 'Recorded on Grand Brainiac board'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', textAlign: 'left' }}>
            {gauntletScores.map((gs, idx) => (
              <div
                key={`${gs.gameId}-${idx}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: 'var(--sp-2) var(--sp-4)',
                  borderRadius: 'var(--r-sm)',
                  background: 'var(--surface-alt)',
                }}
              >
                <span className="t-body-strong">{GAMES_BY_ID[gs.gameId].name}</span>
                <span className="t-mono" style={{ fontWeight: 700 }}>{gs.score} pts</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--sp-4)' }}>
            <Button variant="primary" onClick={onNextPlayer}>
              NEXT PLAYER
            </Button>
            <Button variant="secondary" onClick={onSeeBoard}>
              SEE THE BOARD
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  if (!game || !result || !trace) {
    return (
      <Card>
        <Button variant="primary" onClick={onNextPlayer}>
          NEXT PLAYER
        </Button>
      </Card>
    );
  }

  const heading = result.solved ? 'LEVEL CLEARED' : 'GAME OVER: WATCH THE ALGORITHM';
  const isTop10 = rank !== null && rank <= 10;

  return (
    <Card>
      <div style={{ width: 620, maxWidth: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)', textAlign: 'center' }}>
        <div>
          <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
            {game.name}
          </span>
          <h1
            className="t-display"
            style={{
              fontSize: 44,
              lineHeight: '52px',
              color: result.solved ? 'var(--success)' : 'var(--brand-strong)',
              marginTop: 'var(--sp-2)',
            }}
          >
            {heading}
          </h1>
        </div>

        <div
          style={{
            padding: 'var(--sp-3) var(--sp-5)',
            borderRadius: 'var(--r-pill)',
            background: isTop10 ? 'var(--algo-fill)' : 'var(--surface-alt)',
            color: isTop10 ? 'var(--algo-strong)' : 'var(--ink-muted)',
            alignSelf: 'center',
          }}
        >
          <span className="t-body-strong">
            {isTop10 ? `YOU ARE #${rank} TODAY` : 'Not in the top 10 — yet.'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--sp-3)' }}>
          <StatTile label="SCORE" value={result.score} />
          <StatTile label={`YOUR ${trace.player.label}`} value={result.solved ? trace.player.primary : '—'} />
          <StatTile label="OPTIMAL" value={trace.optimal.primary} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--sp-4)', marginTop: 'var(--sp-2)' }}>
          <Button variant="primary" onClick={onNextPlayer}>
            NEXT PLAYER
          </Button>
          <Button variant="secondary" onClick={onSeeBoard}>
            SEE THE BOARD
          </Button>
        </div>
      </div>
    </Card>
  );
}
