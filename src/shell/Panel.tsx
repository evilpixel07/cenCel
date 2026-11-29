import { useEffect, useState } from 'react';
import { BrainMarkIcon, SoundIcon } from './icons';
import { ROUTE_BREADCRUMBS, type ScreenRoute } from './Router';

interface PanelProps {
  route: ScreenRoute;
  playerLabel?: string;
  difficulty?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onHomeClick: () => void;
}

function formatClock(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function Panel({
  route,
  playerLabel,
  difficulty = 'ROOKIE',
  soundEnabled,
  onToggleSound,
  onHomeClick,
}: PanelProps) {
  const [clock, setClock] = useState(() => formatClock(new Date()));

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock(new Date())), 15_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <header className="shell-panel" role="banner">
      <div className="shell-panel-left">
        <button
          type="button"
          className="shell-brand-btn"
          onClick={onHomeClick}
          title="Return to Attract"
        >
          <span className="shell-brand-mark">
            <BrainMarkIcon size={20} />
          </span>
          <span className="t-micro">Brainiac Arcade</span>
        </button>
        <span className="t-caption shell-breadcrumb">
          Arcade ▸ {ROUTE_BREADCRUMBS[route]}
        </span>
      </div>

      <div className="shell-panel-center">
        {playerLabel ? (
          <span className="t-micro">{playerLabel}</span>
        ) : (
          <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
            STATION READY
          </span>
        )}
      </div>

      <div className="shell-panel-right">
        <span className="t-micro shell-difficulty-pill">{difficulty}</span>
        <button
          type="button"
          className="shell-icon-btn"
          onClick={onToggleSound}
          aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
          title={soundEnabled ? 'Sound on' : 'Sound off'}
        >
          <SoundIcon muted={!soundEnabled} />
        </button>
        <span className="t-mono" style={{ fontSize: '14px', color: 'var(--ink-soft)' }}>
          {clock}
        </span>
      </div>
    </header>
  );
}
