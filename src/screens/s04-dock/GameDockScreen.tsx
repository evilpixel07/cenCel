import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { motionSpec } from '@/design/motion';
import { GAME_REGISTRY, GAMES_BY_ID } from '@/games/index';
import type { GameId, GameMeta } from '@/games/types';
import { createSession } from '@/data/api';
import { useConfigStore } from '@/state/config';
import { useSessionStore } from '@/state/session';
import { navigate, type ScreenRoute } from '@/shell/Router';
import { Button, Chip, EmptyState, PinOverlayPill } from '@/shell/ui/components';
import { PinArtwork, type ArtworkKind } from '@/shell/ui/PinArtwork';
import { Window } from '@/shell/Window';
import '@/screens/screens.css';

type FilterTopic = 'all' | 'pathfinding' | 'dp' | 'heuristics' | 'backtracking' | 'gauntlet';

interface DiscoveryPin {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  topic: Exclude<FilterTopic, 'all'>;
  aspect: 'pin-aspect-portrait' | 'pin-aspect-tall' | 'pin-aspect-editorial' | 'pin-aspect-square';
  artwork: ArtworkKind;
  gameId?: GameId;
  actionType: 'game' | 'gauntlet' | 'hall' | 'study';
  studySummary?: string;
}

const FILTER_CHIPS: Array<{ id: FilterTopic; label: string }> = [
  { id: 'all', label: 'All puzzles' },
  { id: 'pathfinding', label: 'Pathfinding' },
  { id: 'dp', label: 'Dynamic Programming' },
  { id: 'heuristics', label: 'Heuristic Search' },
  { id: 'backtracking', label: 'Backtracking' },
  { id: 'gauntlet', label: 'Gauntlet & Boards' },
];

const EXTRA_DISCOVERY_PINS: DiscoveryPin[] = [
  {
    id: 'study-gauntlet',
    title: 'The Brainiac Gauntlet',
    subtitle: '5-game marathon · ~10–12 min',
    tag: 'Full Marathon',
    topic: 'gauntlet',
    aspect: 'pin-aspect-editorial',
    artwork: 'gauntlet',
    actionType: 'gauntlet',
  },
  {
    id: 'study-bfs',
    title: 'BFS Wavefront Expansion',
    subtitle: 'Guarantees shortest unweighted path',
    tag: 'Pathfinding · O(V+E)',
    topic: 'pathfinding',
    aspect: 'pin-aspect-square',
    artwork: 'bfs-frontier',
    gameId: 'maze',
    actionType: 'study',
    studySummary:
      'Breadth-First Search explores every corridor ring-by-ring at equal distance from the start, ensuring the very first time it reaches the exit it has found the shortest possible path.',
  },
  {
    id: 'study-dp',
    title: 'Why Greedy Fails Knapsack',
    subtitle: 'DP memoizes every capacity state',
    tag: '0/1 Knapsack · O(nW)',
    topic: 'dp',
    aspect: 'pin-aspect-tall',
    artwork: 'dp-table',
    gameId: 'goblins',
    actionType: 'study',
    studySummary:
      'Taking the highest value-per-kg item first often traps a greedy goblin with wasted space. Dynamic Programming builds a table over every weight limit so no optimal combination is missed.',
  },
  {
    id: 'study-manhattan',
    title: 'Manhattan Distance f = g + h',
    subtitle: 'Admissible heuristics guide A*',
    tag: 'A* / IDA* · O(b^d)',
    topic: 'heuristics',
    aspect: 'pin-aspect-square',
    artwork: 'manhattan',
    gameId: 'tiles',
    actionType: 'study',
    studySummary:
      'Counting how many grid steps each tile sits away from its home position never overestimates the work remaining, allowing A* and IDA* to prune millions of useless tile slides.',
  },
  {
    id: 'study-tsp',
    title: 'Bitmask Subset Tours',
    subtitle: 'Never recompute visited sub-loops',
    tag: 'Bitmask DP · O(2ⁿ·n²)',
    topic: 'dp',
    aspect: 'pin-aspect-editorial',
    artwork: 'tsp-subsets',
    gameId: 'courier',
    actionType: 'study',
    studySummary:
      'Each visited subset of cities is encoded as a single binary mask. Bitmask DP caches the shortest path ending at every city for that subset, beating brute-force factorial search.',
  },
  {
    id: 'study-backtrack',
    title: 'Fail Fast with Backtracking',
    subtitle: 'Prune diagonal conflicts early',
    tag: 'N-Queens · O(N!)',
    topic: 'backtracking',
    aspect: 'pin-aspect-square',
    artwork: 'backtrack-tree',
    gameId: 'queens',
    actionType: 'study',
    studySummary:
      'Instead of placing all N queens before checking for attacks, backtracking checks row and diagonal conflicts on every placement and retreats immediately when a branch becomes impossible.',
  },
  {
    id: 'study-hall',
    title: 'Hall of Brainiacs',
    subtitle: 'Compare today’s top human runs',
    tag: 'Live Standings',
    topic: 'gauntlet',
    aspect: 'pin-aspect-square',
    artwork: 'hall',
    actionType: 'hall',
  },
];

function gameTopic(id: GameId): Exclude<FilterTopic, 'all'> {
  if (id === 'maze') return 'pathfinding';
  if (id === 'goblins' || id === 'courier') return 'dp';
  if (id === 'tiles') return 'heuristics';
  return 'backtracking';
}

function gameAspect(idx: number): DiscoveryPin['aspect'] {
  const order: DiscoveryPin['aspect'][] = [
    'pin-aspect-portrait',
    'pin-aspect-square',
    'pin-aspect-editorial',
    'pin-aspect-tall',
    'pin-aspect-portrait',
  ];
  return order[idx % order.length];
}

export function GameDockScreen({
  onLaunchGame,
  onBack,
}: {
  onLaunchGame: (route: ScreenRoute) => void;
  onBack: () => void;
}) {
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const difficulty = useSessionStore((s) => s.difficulty);
  const setDifficulty = useSessionStore((s) => s.setDifficulty);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const startGauntlet = useSessionStore((s) => s.startGauntlet);
  const setMode = useSessionStore((s) => s.setMode);

  const searchQuery = useConfigStore((s) => s.searchQuery);
  const setSearchQuery = useConfigStore((s) => s.setSearchQuery);

  const [activeTopic, setActiveTopic] = useState<FilterTopic>('all');
  const [pendingGame, setPendingGame] = useState<GameMeta | null>(null);
  const [countdownIdx, setCountdownIdx] = useState(0);
  const [studyModal, setStudyModal] = useState<DiscoveryPin | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pendingGame && !studyModal) {
        e.preventDefault();
        onBack();
      } else if (e.key === 'Escape' && studyModal) {
        setStudyModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBack, pendingGame, studyModal]);

  useEffect(() => {
    if (!pendingGame) return;

    if (countdownIdx >= COPY.s04Dock.countdown.length) {
      onLaunchGame(pendingGame.route);
      return;
    }

    const delay = countdownIdx === 3 ? 350 : 280;
    const t = window.setTimeout(() => {
      setCountdownIdx((i) => i + 1);
    }, delay);

    return () => window.clearTimeout(t);
  }, [pendingGame, countdownIdx, onLaunchGame]);

  const handlePickGame = async (game: GameMeta) => {
    if (pendingGame) return;
    setStudyModal(null);
    setMode('quick');
    setCountdownIdx(0);
    setPendingGame(game);

    const res = await createSession({
      nickname: nickname || 'GUEST',
      category,
      mode: 'quick',
      difficulty,
    });
    setSessionId(res.id);
  };

  const handleStartGauntlet = async () => {
    startGauntlet();
    const res = await createSession({
      nickname: nickname || 'GUEST',
      category,
      mode: 'gauntlet',
      difficulty,
    });
    setSessionId(res.id);
    onLaunchGame('s05-maze');
  };

  const allPins = useMemo<DiscoveryPin[]>(() => {
    const gamePins: DiscoveryPin[] = GAME_REGISTRY.map((g, idx) => {
      const maxSecs = Math.round(g.timeLimitMs[difficulty] / 1000);
      return {
        id: g.id,
        title: g.name,
        subtitle: `${maxSecs}s · ${g.story}`,
        tag: g.algorithmTag,
        topic: gameTopic(g.id),
        aspect: gameAspect(idx),
        artwork: g.id,
        gameId: g.id,
        actionType: 'game',
      };
    });
    return [...gamePins, ...EXTRA_DISCOVERY_PINS];
  }, [difficulty]);

  const visiblePins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allPins.filter((pin) => {
      if (activeTopic !== 'all' && pin.topic !== activeTopic) return false;
      if (!q) return true;
      return (
        pin.title.toLowerCase().includes(q) ||
        pin.subtitle.toLowerCase().includes(q) ||
        pin.tag.toLowerCase().includes(q)
      );
    });
  }, [allPins, activeTopic, searchQuery]);

  const handlePinClick = (pin: DiscoveryPin) => {
    if (pin.actionType === 'game' && pin.gameId) {
      void handlePickGame(GAMES_BY_ID[pin.gameId]);
    } else if (pin.actionType === 'gauntlet') {
      void handleStartGauntlet();
    } else if (pin.actionType === 'hall') {
      navigate('s12-hall');
    } else if (pin.actionType === 'study') {
      setStudyModal(pin);
    }
  };

  return (
    <div className="page-band-canvas" style={{ flex: 1 }}>
      <div className="page-section-tight" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)' }}>
        {/* Header & Difficulty Strip */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-lg)' }}>
          <div>
            <h1 className="t-heading-xl">
              {searchQuery.trim() ? `Results for “${searchQuery.trim()}”` : 'Explore puzzles & algorithms'}
            </h1>
            <p className="t-body-sm-strong" style={{ color: 'var(--mute)', margin: 'var(--sp-xxs) 0 0' }}>
              {visiblePins.length} {visiblePins.length === 1 ? 'pin' : 'pins'} · {difficulty.toUpperCase()} tier
            </p>
          </div>

          <div style={{ display: 'flex', gap: 'var(--sp-sm)', alignItems: 'center', flexWrap: 'wrap' }}>
            {COPY.difficulties.map((d) => (
              <Chip
                key={d.id}
                selected={difficulty === d.id}
                onClick={() => setDifficulty(d.id)}
              >
                {d.label}
              </Chip>
            ))}
            <Button variant="ghost" onClick={onBack}>
              {COPY.s03Mode.back}
            </Button>
          </div>
        </div>

        {/* Filter Chips Strip */}
        <div style={{ display: 'flex', gap: 'var(--sp-sm)', flexWrap: 'wrap' }}>
          {FILTER_CHIPS.map((chip) => (
            <Chip
              key={chip.id}
              selected={activeTopic === chip.id}
              onClick={() => setActiveTopic(chip.id)}
            >
              {chip.label}
            </Chip>
          ))}
        </div>

        {/* Column Masonry Pin Grid (no internal padding, 8px gutters, 16px card radius) */}
        {visiblePins.length === 0 ? (
          <div className="ui-card-soft">
            <EmptyState
              title="No matching puzzles found"
              body="Try clearing your search or switching back to All puzzles."
              actionLabel="Reset filters"
              onAction={() => {
                setSearchQuery('');
                setActiveTopic('all');
              }}
            />
          </div>
        ) : (
          <div className="masonry-grid">
            {visiblePins.map((pin) => {
              const Icon = pin.gameId ? GAMES_BY_ID[pin.gameId].icon : null;
              return (
                <div key={pin.id} className="masonry-item">
                  <button
                    type="button"
                    className={`ui-pin-card ui-pin-card-interactive ${pin.aspect}`}
                    onClick={() => handlePinClick(pin)}
                    aria-label={pin.title}
                  >
                    <PinArtwork kind={pin.artwork} />

                    <div className="pin-top-badges">
                      <PinOverlayPill>{pin.tag}</PinOverlayPill>
                      {pin.actionType === 'game' && (
                        <span className="ui-btn-pill-on-image" style={{ padding: '6px 12px', fontSize: 12 }}>
                          Play
                        </span>
                      )}
                    </div>

                    <div className="ui-pin-bottom-bar">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-sm)', minWidth: 0 }}>
                        {Icon && (
                          <span className="ui-pin-avatar">
                            <Icon size={16} />
                          </span>
                        )}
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
                            {pin.title}
                          </div>
                          <div
                            className="t-caption-sm"
                            style={{
                              color: 'var(--on-dark-mute)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {pin.subtitle}
                          </div>
                        </div>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Study Pin Detail Modal */}
      <AnimatePresence>
        {studyModal && (
          <div className="ui-modal-scrim" onClick={() => setStudyModal(null)}>
            <div onClick={(e) => e.stopPropagation()}>
              <Window title={studyModal.title} onClose={() => setStudyModal(null)} width={520}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)' }}>
                  <div className="ui-pin-card" style={{ aspectRatio: '16 / 10' }}>
                    <PinArtwork kind={studyModal.artwork} />
                    <div className="pin-top-badges">
                      <PinOverlayPill>{studyModal.tag}</PinOverlayPill>
                    </div>
                  </div>
                  <p className="t-body-md" style={{ margin: 0 }}>
                    {studyModal.studySummary}
                  </p>
                  {studyModal.gameId && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--sp-md)' }}>
                      <Button variant="secondary" onClick={() => setStudyModal(null)}>
                        Close
                      </Button>
                      <Button
                        variant="primary"
                        onClick={() => void handlePickGame(GAMES_BY_ID[studyModal.gameId!])}
                      >
                        Play {GAMES_BY_ID[studyModal.gameId].name} →
                      </Button>
                    </div>
                  )}
                </div>
              </Window>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Launch Countdown Modal */}
      <AnimatePresence>
        {pendingGame && countdownIdx < COPY.s04Dock.countdown.length && (
          <motion.div
            className="ui-modal-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="ui-modal-card"
              style={{
                width: 360,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 'var(--sp-lg)',
              }}
            >
              <span className="t-heading-md" style={{ color: 'var(--mute)' }}>
                {pendingGame.name}
              </span>
              <motion.div
                key={countdownIdx}
                initial={motionSpec.countdownPop.initial}
                animate={motionSpec.countdownPop.animate}
                exit={motionSpec.countdownPop.exit}
                transition={motionSpec.countdownPop.transition}
                className="t-display-xl"
                style={{
                  color: countdownIdx === 3 ? 'var(--primary)' : 'var(--ink)',
                }}
              >
                {COPY.s04Dock.countdown[countdownIdx]}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
