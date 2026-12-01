import { useEffect, useState } from 'react';
import { COPY } from '@/content/copy';
import { fetchTopToday, type TopTodayEntry } from '@/data/api';
import { GAME_REGISTRY } from '@/games/index';
import { Button, PinOverlayPill } from '@/shell/ui/components';
import { PinArtwork, type ArtworkKind } from '@/shell/ui/PinArtwork';
import { navigate } from '@/shell/Router';
import '@/screens/screens.css';

const CATEGORY_TILES: Array<{ title: string; tag: string; kind: ArtworkKind }> = [
  { title: 'Shortest Pathfinding', tag: 'BFS · O(V+E)', kind: 'bfs-frontier' },
  { title: 'Dynamic Programming', tag: '0/1 Knapsack', kind: 'dp-table' },
  { title: 'Heuristic Search', tag: 'A* · Manhattan', kind: 'manhattan' },
  { title: 'Constraint Backtracking', tag: 'N-Queens DFS', kind: 'backtrack-tree' },
];

export function AttractScreen({
  onStart,
  onSeeBoard,
}: {
  onStart: () => void;
  onSeeBoard: () => void;
}) {
  const [lineIdx, setLineIdx] = useState(0);
  const [topToday, setTopToday] = useState<TopTodayEntry | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLineIdx((i) => (i + 1) % COPY.app.rotatingLines.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    let active = true;
    fetchTopToday().then((entry) => {
      if (active) setTopToday(entry);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'A') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  const handleExploreOrPlay = () => {
    navigate('s04-dock');
  };

  return (
    <div>
      {/* Hero Band (surface-soft warm cream wash, 70px Pin Sans headline, staggered visual pin strip) */}
      <section className="page-band-soft">
        <div className="page-section">
          <div className="hero-header">
            {topToday && (
              <PinOverlayPill style={{ border: '1px solid var(--hairline)' }}>
                {COPY.s01Attract.topToday}: {topToday.nickname} · {topToday.score.toLocaleString()}
              </PinOverlayPill>
            )}

            <h1 className="t-display-xl">Outsmart the machine on Brainiac</h1>

            <p className="t-body-md" style={{ color: 'var(--body)', maxWidth: 580, margin: 0 }}>
              {COPY.app.rotatingLines[lineIdx]} Play five 60-second visual puzzles, then watch classical computer science solve each board side-by-side.
            </p>

            <div style={{ display: 'flex', gap: 'var(--sp-md)', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
              <Button variant="secondary" onClick={onStart}>
                {COPY.s01Attract.pressStart}
              </Button>
              <Button variant="ghost" onClick={onSeeBoard}>
                Hall of Brainiacs →
              </Button>
            </div>
          </div>

          {/* Staggered 5-Pin Hero Showcase */}
          <div className="hero-pin-strip">
            {GAME_REGISTRY.map((game, idx) => {
              const Icon = game.icon;
              const aspectClass =
                idx % 3 === 0 ? 'pin-aspect-portrait' : idx % 2 === 1 ? 'pin-aspect-square' : 'pin-aspect-editorial';
              return (
                <div key={game.id} className="hero-pin-col">
                  <button
                    type="button"
                    className={`ui-pin-card ui-pin-card-interactive ${aspectClass}`}
                    onClick={onStart}
                    aria-label={`Play ${game.name}`}
                  >
                    <PinArtwork kind={game.id} />
                    <div className="pin-top-badges">
                      <PinOverlayPill>{game.algorithm}</PinOverlayPill>
                    </div>
                    <div className="ui-pin-bottom-bar">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-sm)', minWidth: 0 }}>
                        <span className="ui-pin-avatar">
                          <Icon size={16} />
                        </span>
                        <span className="t-body-sm-strong" style={{ color: 'var(--on-dark)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {game.name}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Category Tiles Section ("Bring classic algorithms to life") */}
      <section className="page-band-canvas">
        <div className="page-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 'var(--sp-lg)', marginBottom: 'var(--sp-xl)', flexWrap: 'wrap' }}>
            <div>
              <h2 className="t-heading-xl">Bring your favorite algorithms to life</h2>
              <p className="t-body-md" style={{ color: 'var(--mute)', margin: 'var(--sp-sm) 0 0' }}>
                Explore visual challenges by algorithmic paradigm.
              </p>
            </div>
            <button type="button" className="ui-link-inline" onClick={handleExploreOrPlay}>
              Explore all puzzles →
            </button>
          </div>

          <div className="category-grid">
            {CATEGORY_TILES.map((tile) => (
              <button
                key={tile.title}
                type="button"
                className="ui-category-tile"
                onClick={handleExploreOrPlay}
              >
                <div className="ui-category-tile-thumb">
                  <PinArtwork kind={tile.kind} />
                  <div className="pin-top-badges">
                    <PinOverlayPill>{tile.tag}</PinOverlayPill>
                  </div>
                </div>
                <span className="t-body-strong">{tile.title}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Alternating Feature Row 1 (Canvas card, image left / text right) */}
      <section className="page-band-soft">
        <div className="page-section">
          <div className="ui-feature-card feature-split">
            <div className="ui-pin-card-large feature-media">
              <PinArtwork kind="courier" />
              <div className="pin-top-badges">
                <PinOverlayPill>Ghost Replay · Side by Side</PinOverlayPill>
              </div>
            </div>
            <div className="feature-copy">
              <h2 className="t-heading-xl">See how the machine thinks</h2>
              <p className="t-body-md" style={{ margin: 0 }}>
                Every puzzle ends with an animated algorithm reveal. Compare your human intuition in crisp blue against optimal BFS frontiers, A* heuristics, Bitmask DP subsets, and recursive backtracking.
              </p>
              <Button variant="primary" onClick={onStart}>
                Try a puzzle
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Alternating Feature Row 2 (Soft card, text left / image right) */}
      <section className="page-band-canvas">
        <div className="page-section">
          <div className="ui-feature-card-soft feature-split feature-split-reverse">
            <div className="ui-pin-card-large feature-media">
              <PinArtwork kind="gauntlet" />
              <div className="pin-top-badges">
                <PinOverlayPill>5 Games · ~10–12 min</PinOverlayPill>
              </div>
            </div>
            <div className="feature-copy">
              <h2 className="t-heading-xl">Enter the Brainiac Gauntlet</h2>
              <p className="t-body-md" style={{ margin: 0 }}>
                Ready for all five challenges back-to-back? Chain Cyber Maze Rush, Greedy Goblins, Glitch Tiles, Courier Chaos, and Backtrack Attack into a single Grand Brainiac standing.
              </p>
              <Button variant="primary" onClick={onStart}>
                Start the Gauntlet
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Dark Editorial CTA Strip (design.md hero-cta-strip) */}
      <section className="ui-hero-cta-strip">
        <div
          style={{
            maxWidth: 'var(--container-max)',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--sp-xl)',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 className="t-heading-xl" style={{ color: 'var(--on-dark)' }}>
              Five games. One algorithm. Zero mercy.
            </h2>
            <p className="t-body-md" style={{ color: 'var(--on-dark-mute)', margin: 'var(--sp-sm) 0 0' }}>
              Check today&apos;s highest human benchmarks or claim your spot at #1.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 'var(--sp-md)', flexWrap: 'wrap' }}>
            <Button variant="primary" onClick={onSeeBoard}>
              View Hall of Brainiacs
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
