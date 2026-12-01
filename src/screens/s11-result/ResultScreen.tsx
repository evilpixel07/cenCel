import { GAMES_BY_ID } from '@/games/index';
import { useRunStore } from '@/state/run';
import { useSessionStore } from '@/state/session';
import { Button, PinOverlayPill, StatTile } from '@/shell/ui/components';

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
      <div className="shell-centered page-band-soft">
        <div
          className="ui-modal-card"
          style={{
            width: 640,
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--sp-xl)',
            textAlign: 'center',
          }}
        >
          <div>
            <PinOverlayPill style={{ background: 'var(--surface-card)' }}>
              The Brainiac Gauntlet {gauntletPartial ? '· Partial run' : '· Complete'}
            </PinOverlayPill>
            <h1 className="t-display-lg t-tabular" style={{ marginTop: 'var(--sp-md)' }}>
              Gauntlet total: {total.toLocaleString()}
            </h1>
          </div>

          <div
            style={{
              padding: 'var(--sp-md) var(--sp-lg)',
              borderRadius: 'var(--r-full)',
              background: isTop10 ? 'var(--success-pale)' : 'var(--surface-card)',
              color: isTop10 ? 'var(--success-deep)' : 'var(--mute)',
              alignSelf: 'center',
            }}
          >
            <span className="t-body-sm-strong">
              {isTop10 ? `You placed #${gauntletRank} on Grand Brainiac` : 'Recorded on the Grand Brainiac board'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-sm)', textAlign: 'left' }}>
            {gauntletScores.map((gs, idx) => (
              <div
                key={`${gs.gameId}-${idx}`}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 16px',
                  borderRadius: 'var(--r-md)',
                  background: 'var(--surface-card)',
                }}
              >
                <span className="t-body-strong">{GAMES_BY_ID[gs.gameId].name}</span>
                <span className="t-body-strong t-tabular">{gs.score.toLocaleString()} pts</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--sp-md)', flexWrap: 'wrap' }}>
            <Button variant="primary" onClick={onNextPlayer}>
              Next player
            </Button>
            <Button variant="secondary" onClick={onSeeBoard}>
              See the board
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!game || !result || !trace) {
    return (
      <div className="shell-centered page-band-soft">
        <div className="ui-modal-card" style={{ width: 420, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)', alignItems: 'center' }}>
          <h1 className="t-heading-lg">Run finished</h1>
          <Button variant="primary" onClick={onNextPlayer}>
            Next player
          </Button>
        </div>
      </div>
    );
  }

  const heading = result.solved ? 'Level cleared' : 'Algorithm completed the run';
  const isTop10 = rank !== null && rank <= 10;

  return (
    <div className="shell-centered page-band-soft">
      <div
        className="ui-modal-card"
        style={{
          width: 600,
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--sp-xl)',
          textAlign: 'center',
        }}
      >
        <div>
          <span className="t-body-sm-strong" style={{ color: 'var(--mute)' }}>
            {game.name}
          </span>
          <h1
            className="t-display-lg"
            style={{
              color: result.solved ? 'var(--success-deep)' : 'var(--ink)',
              marginTop: 'var(--sp-xs)',
            }}
          >
            {heading}
          </h1>
        </div>

        <div
          style={{
            padding: '10px 18px',
            borderRadius: 'var(--r-full)',
            background: isTop10 ? 'var(--success-pale)' : 'var(--surface-card)',
            color: isTop10 ? 'var(--success-deep)' : 'var(--mute)',
            alignSelf: 'center',
          }}
        >
          <span className="t-body-sm-strong">
            {isTop10 ? `You ranked #${rank} today` : 'Not in the top 10 yet — keep climbing!'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'var(--sp-md)' }}>
          <StatTile label="Score" value={result.score.toLocaleString()} />
          <StatTile label={`Your ${trace.player.label}`} value={result.solved ? trace.player.primary : '—'} />
          <StatTile label="Optimal" value={trace.optimal.primary} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--sp-md)', flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={onNextPlayer}>
            Next player
          </Button>
          <Button variant="secondary" onClick={onSeeBoard}>
            See the board
          </Button>
        </div>
      </div>
    </div>
  );
}
