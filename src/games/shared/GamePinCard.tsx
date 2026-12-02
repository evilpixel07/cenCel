import type { GameMeta } from '@/games/types';
import { PinArtwork } from '@/shell/ui/PinArtwork';
import { PinOverlayPill } from '@/shell/ui/components';

export function GamePinCard({
  game,
  subtitle,
  actionLabel,
  onClick,
}: {
  game: GameMeta;
  subtitle?: string;
  actionLabel?: string;
  onClick: () => void;
}) {
  const Icon = game.icon;

  return (
    <button
      type="button"
      className="ui-pin-card ui-pin-card-interactive pin-aspect-portrait"
      onClick={onClick}
      aria-label={`Play ${game.name}`}
    >
      <PinArtwork kind={game.id} />

      <div className="pin-top-badges">
        <PinOverlayPill>{game.algorithm}</PinOverlayPill>
        {actionLabel && (
          <span className="ui-btn-pill-on-image" style={{ padding: '6px 12px', fontSize: 12 }}>
            {actionLabel}
          </span>
        )}
      </div>

      <div className="ui-pin-bottom-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-sm)', minWidth: 0 }}>
          <span className="ui-pin-avatar">
            <Icon size={16} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div
              className="t-body-sm-strong"
              style={{
                color: 'var(--on-dark)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {game.name}
            </div>
            {subtitle && (
              <div
                className="t-caption-sm"
                style={{
                  color: 'var(--on-dark-mute)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {subtitle}
              </div>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
