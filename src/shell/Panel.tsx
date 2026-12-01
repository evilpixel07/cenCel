import { useState } from 'react';
import { BrainMarkIcon, MenuIcon, SearchIcon, SoundIcon } from './icons';
import { navigate, type ScreenRoute } from './Router';
import { Button, IconButton, SearchBar } from './ui/components';
import { useConfigStore } from '@/state/config';

interface PanelProps {
  route: ScreenRoute;
  nickname?: string;
  difficulty?: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onHomeClick: () => void;
}

export function Panel({
  route,
  nickname,
  difficulty = 'ROOKIE',
  soundEnabled,
  onToggleSound,
  onHomeClick,
}: PanelProps) {
  const searchQuery = useConfigStore((s) => s.searchQuery);
  const setSearchQuery = useConfigStore((s) => s.setSearchQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const isHomeHero = route === 's01-attract';

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length > 0 && route !== 's04-dock') {
      navigate('s04-dock');
    }
  };

  const handlePrimaryCta = () => {
    setMobileMenuOpen(false);
    if (nickname) {
      navigate('s04-dock');
    } else {
      navigate('s02-register');
    }
  };

  const go = (target: ScreenRoute) => {
    setMobileMenuOpen(false);
    navigate(target);
  };

  return (
    <>
      <header className="shell-nav" data-inner={isHomeHero ? 'false' : 'true'} role="banner">
        <div className="shell-nav-left">
          <div className="shell-nav-mobile-left">
            <IconButton
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <MenuIcon size={20} />
            </IconButton>
          </div>

          <button
            type="button"
            className="shell-brand-btn"
            onClick={() => {
              setMobileMenuOpen(false);
              onHomeClick();
            }}
            title="Brainiac Arcade Home"
          >
            <span className="shell-brand-badge" aria-hidden="true">
              <BrainMarkIcon size={18} />
            </span>
            <span className="shell-brand-wordmark">Brainiac</span>
          </button>

          <button
            type="button"
            className="shell-nav-link"
            data-active={route === 's04-dock'}
            onClick={() => go('s04-dock')}
          >
            Explore
          </button>
        </div>

        <div className="shell-nav-search">
          <SearchBar
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search puzzles, algorithms, ideas..."
            aria-label="Search puzzles and algorithms"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                navigate('s04-dock');
              }
            }}
          />
        </div>

        <div className="shell-nav-right">
          <button
            type="button"
            className="shell-nav-link"
            data-active={route === 's12-hall'}
            onClick={() => go('s12-hall')}
          >
            Hall of Fame
          </button>

          <button
            type="button"
            className="shell-nav-link shell-nav-desktop-secondary"
            data-active={route === 's03-mode'}
            onClick={() => go(nickname ? 's03-mode' : 's02-register')}
          >
            Gauntlet
          </button>

          <button
            type="button"
            className="shell-nav-link shell-nav-desktop-secondary"
            data-active={route === 'admin'}
            onClick={() => go('admin')}
          >
            Staff
          </button>

          {nickname && (
            <span className="shell-nav-player-pill">
              {nickname} · {difficulty}
            </span>
          )}

          <div className="shell-nav-desktop-sound">
            <IconButton
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
              title={soundEnabled ? 'Sound on' : 'Sound off'}
            >
              <SoundIcon muted={!soundEnabled} />
            </IconButton>
          </div>

          <div className="shell-nav-mobile-search-btn">
            <IconButton
              aria-label="Toggle search"
              onClick={() => setMobileSearchOpen((v) => !v)}
            >
              <SearchIcon size={18} />
            </IconButton>
          </div>

          <Button variant="primary" onClick={handlePrimaryCta}>
            {nickname ? 'Play' : 'Sign up'}
          </Button>
        </div>
      </header>

      {mobileSearchOpen && (
        <div className="shell-mobile-search-bar">
          <SearchBar
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Search puzzles, algorithms..."
            aria-label="Mobile search"
            autoFocus
          />
        </div>
      )}

      {mobileMenuOpen && (
        <nav className="shell-mobile-drawer" aria-label="Mobile navigation">
          <button type="button" className="shell-nav-link" data-active={route === 's01-attract'} onClick={() => go('s01-attract')}>
            Home
          </button>
          <button type="button" className="shell-nav-link" data-active={route === 's04-dock'} onClick={() => go('s04-dock')}>
            Explore Puzzles
          </button>
          <button type="button" className="shell-nav-link" data-active={route === 's12-hall'} onClick={() => go('s12-hall')}>
            Hall of Brainiacs
          </button>
          <button type="button" className="shell-nav-link" data-active={route === 's03-mode'} onClick={() => go(nickname ? 's03-mode' : 's02-register')}>
            The Gauntlet
          </button>
          <button type="button" className="shell-nav-link" data-active={route === 'kitchen-sink'} onClick={() => go('kitchen-sink')}>
            Design Kit
          </button>
          <button type="button" className="shell-nav-link" data-active={route === 'admin'} onClick={() => go('admin')}>
            Control Room
          </button>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 'var(--sp-sm)' }}>
            <span className="t-body-sm" style={{ color: 'var(--mute)' }}>
              {nickname ? `Player: ${nickname}` : 'Ready for next visitor'}
            </span>
            <IconButton onClick={onToggleSound} aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}>
              <SoundIcon muted={!soundEnabled} />
            </IconButton>
          </div>
        </nav>
      )}
    </>
  );
}
