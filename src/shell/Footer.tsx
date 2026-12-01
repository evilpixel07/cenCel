import { useState } from 'react';
import { BrainMarkIcon } from './icons';
import { navigate, type ScreenRoute } from './Router';

interface FooterColumn {
  id: string;
  title: string;
  links: Array<{ label: string; route: ScreenRoute }>;
}

const FOOTER_COLUMNS: FooterColumn[] = [
  {
    id: 'games',
    title: 'Puzzles',
    links: [
      { label: 'Explore all games', route: 's04-dock' },
      { label: 'Cyber Maze Rush', route: 's04-dock' },
      { label: 'Greedy Goblins', route: 's04-dock' },
      { label: 'Glitch Tiles', route: 's04-dock' },
      { label: 'Courier Chaos', route: 's04-dock' },
    ],
  },
  {
    id: 'algorithms',
    title: 'Algorithms',
    links: [
      { label: 'Breadth-First Search', route: 's04-dock' },
      { label: '0/1 Knapsack DP', route: 's04-dock' },
      { label: 'A* & IDA* Search', route: 's04-dock' },
      { label: 'Bitmask TSP', route: 's04-dock' },
      { label: 'Backtracking N-Queens', route: 's04-dock' },
    ],
  },
  {
    id: 'compete',
    title: 'Compete',
    links: [
      { label: 'Sign up to play', route: 's02-register' },
      { label: 'Quick Play vs Gauntlet', route: 's03-mode' },
      { label: 'Hall of Brainiacs', route: 's12-hall' },
    ],
  },
  {
    id: 'station',
    title: 'About',
    links: [
      { label: 'Home showcase', route: 's01-attract' },
      { label: 'Design Kit', route: 'kitchen-sink' },
      { label: 'Control Room', route: 'admin' },
    ],
  },
];

export function Footer() {
  const [openCols, setOpenCols] = useState<Record<string, boolean>>({});

  const toggleCol = (id: string) => {
    setOpenCols((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <footer className="shell-footer">
      <div className="shell-footer-inner">
        <div className="shell-footer-grid">
          {FOOTER_COLUMNS.map((col) => {
            const expanded = Boolean(openCols[col.id]);
            return (
              <div key={col.id} className="shell-footer-col">
                <h2 className="t-body-sm-strong shell-footer-col-title">{col.title}</h2>
                <button
                  type="button"
                  className="t-body-sm-strong shell-footer-accordion-btn"
                  aria-expanded={expanded}
                  onClick={() => toggleCol(col.id)}
                >
                  <span>{col.title}</span>
                  <span>{expanded ? '−' : '+'}</span>
                </button>
                <ul className="shell-footer-links" data-collapsed={expanded ? 'false' : 'true'}>
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <button
                        type="button"
                        className="shell-footer-link"
                        onClick={() => navigate(link.route)}
                      >
                        {link.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        <div className="shell-footer-bottom">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-sm)' }}>
            <span className="shell-brand-badge" style={{ width: 24, height: 24 }} aria-hidden="true">
              <BrainMarkIcon size={14} />
            </span>
            <span className="t-body-sm-strong" style={{ color: 'var(--primary)' }}>
              Brainiac
            </span>
          </div>
          <span className="t-caption-sm">
            © 2026 Brainiac Arcade · Five Games. One Algorithm. Zero Mercy.
          </span>
        </div>
      </div>
    </footer>
  );
}
