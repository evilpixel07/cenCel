import { motion } from 'framer-motion';
import { motionSpec } from '@/design/motion';
import {
  CourierIcon,
  GoblinsIcon,
  KeyIcon,
  MazeIcon,
  QueensIcon,
  TilesIcon,
} from './icons';
import type { ScreenRoute } from './Router';

export interface DockItem {
  id: string;
  label: string;
  route: ScreenRoute;
  icon: React.ComponentType<{ size?: number }>;
}

const GAME_ITEMS: DockItem[] = [
  { id: 'maze', label: 'Cyber Maze Rush', route: 's05-maze', icon: MazeIcon },
  { id: 'goblins', label: 'Greedy Goblins', route: 's06-goblins', icon: GoblinsIcon },
  { id: 'tiles', label: 'Glitch Tiles', route: 's07-tiles', icon: TilesIcon },
  { id: 'courier', label: 'Courier Chaos', route: 's08-courier', icon: CourierIcon },
  { id: 'queens', label: 'Backtrack Attack', route: 's09-queens', icon: QueensIcon },
];

interface DockProps {
  activeRoute: ScreenRoute;
  onSelect: (route: ScreenRoute) => void;
}

export function Dock({ activeRoute, onSelect }: DockProps) {
  return (
    <nav className="shell-dock-wrap" aria-label="Arcade Dock">
      <div className="shell-dock">
        {GAME_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.route;
          return (
            <motion.button
              key={item.id}
              type="button"
              className="dock-tile"
              data-active={active}
              title={item.label}
              aria-label={item.label}
              whileHover={motionSpec.dockHover}
              whileTap={motionSpec.dockLaunch}
              onClick={() => onSelect(item.route)}
            >
              <Icon size={36} />
            </motion.button>
          );
        })}

        <div className="dock-divider" aria-hidden="true" />

        <motion.button
          type="button"
          className="dock-tile"
          data-active={activeRoute === 's13-admin-login' || activeRoute === 's14-control'}
          title="Control Room"
          aria-label="Control Room"
          whileHover={motionSpec.dockHover}
          onClick={() => onSelect('s13-admin-login')}
        >
          <KeyIcon size={28} />
        </motion.button>
      </div>
    </nav>
  );
}
