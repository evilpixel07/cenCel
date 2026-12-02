import { BrainMarkIcon } from './icons';
import { navigate, type ScreenRoute } from './Router';

const FOOTER_LINKS: Array<{ label: string; route: ScreenRoute }> = [
  { label: 'Home', route: 's01-attract' },
  { label: 'Games', route: 's04-dock' },
  { label: 'Leaderboard', route: 's12-hall' },
  { label: 'Staff', route: 'admin' },
];

export function Footer() {
  return (
    <footer className="shell-footer">
      <div className="shell-footer-inner">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-sm)' }}>
          <span className="shell-brand-badge" style={{ width: 24, height: 24 }} aria-hidden="true">
            <BrainMarkIcon size={14} />
          </span>
          <span className="t-body-sm-strong" style={{ color: 'var(--primary)' }}>
            Brainiac Arcade
          </span>
          <span className="t-caption-sm" style={{ marginLeft: 'var(--sp-sm)' }}>
            © 2026
          </span>
        </div>

        <nav className="shell-footer-nav" aria-label="Footer navigation">
          {FOOTER_LINKS.map((link) => (
            <button
              key={link.route}
              type="button"
              className="shell-footer-link"
              onClick={() => navigate(link.route)}
            >
              {link.label}
            </button>
          ))}
        </nav>
      </div>
    </footer>
  );
}
