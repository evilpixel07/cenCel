import { useEffect, useState } from 'react';
import { COPY } from '@/content/copy';
import {
  fetchGameBoard,
  fetchGrandBoard,
  type BoardStats,
  type GameBoardEntry,
  type GrandBoardEntry,
} from '@/data/api';
import type { Difficulty, GameId } from '@/games/types';
import { useSessionStore } from '@/state/session';
import { Button, Card, Chip, EmptyState } from '@/shell/ui/components';

type BoardTab = 'grand' | GameId;

const TABS: Array<{ id: BoardTab; label: string }> = [
  { id: 'grand', label: 'GRAND BRAINIAC' },
  { id: 'maze', label: 'TOP DRIVERS' },
  { id: 'goblins', label: 'TOP LOOTERS' },
  { id: 'tiles', label: 'TOP DEBUGGERS' },
  { id: 'courier', label: 'TOP COURIERS' },
  { id: 'queens', label: 'TOP STRATEGISTS' },
];

function formatDuration(ms: number): string {
  const secs = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function HallScreen({
  onNextPlayer,
  onBack,
}: {
  onNextPlayer: () => void;
  onBack: () => void;
}) {
  const currentSessionId = useSessionStore((s) => s.sessionId);
  const defaultDifficulty = useSessionStore((s) => s.difficulty);

  const [tab, setTab] = useState<BoardTab>('grand');
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);
  const [grandRows, setGrandRows] = useState<GrandBoardEntry[]>([]);
  const [gameRows, setGameRows] = useState<GameBoardEntry[]>([]);
  const [stats, setStats] = useState<BoardStats>({ playersToday: 0, gamesPlayed: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    if (tab === 'grand') {
      fetchGrandBoard().then((res) => {
        if (!active) return;
        setGrandRows(res.runs);
        setStats(res.stats);
        setLoading(false);
      });
    } else {
      fetchGameBoard(tab, difficulty).then((res) => {
        if (!active) return;
        setGameRows(res.scores);
        setStats(res.stats);
        setLoading(false);
      });
    }

    return () => {
      active = false;
    };
  }, [tab, difficulty]);

  // FR-036: 60s idle return on Hall (resets on tab/difficulty change)
  useEffect(() => {
    const id = window.setTimeout(onNextPlayer, 60_000);
    return () => window.clearTimeout(id);
  }, [onNextPlayer, tab, difficulty]);

  const rows = tab === 'grand' ? grandRows : gameRows;

  return (
    <div style={{ width: '100%', maxWidth: 'min(1200px, 95vw)', height: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <h1 className="t-h1">HALL OF BRAINIACS</h1>
        <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
          <Button variant="secondary" onClick={onBack}>
            ← Back
          </Button>
          <Button variant="primary" onClick={onNextPlayer}>
            NEXT PLAYER
          </Button>
        </div>
      </div>

      {/* Six Tabs */}
      <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          {TABS.map((t) => (
            <Chip key={t.id} selected={tab === t.id} onClick={() => setTab(t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>

        {tab !== 'grand' && (
          <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
            {COPY.difficulties.map((d) => (
              <Chip
                key={d.id}
                selected={difficulty === d.id}
                onClick={() => setDifficulty(d.id)}
              >
                {d.label}
              </Chip>
            ))}
          </div>
        )}
      </div>

      {/* Leaderboard Table */}
      <Card>
        <div style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
          {!loading && rows.length === 0 ? (
            <EmptyState
              title="NO SCORES YET"
              body="Be the first name on the board."
              actionLabel="PLAY NOW"
              onAction={onNextPlayer}
            />
          ) : tab === 'grand' ? (
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="t-micro">#</th>
                  <th className="t-micro">PLAYER</th>
                  <th className="t-micro">CAT</th>
                  <th className="t-micro">TIER</th>
                  <th className="t-micro" data-sorted="true">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {grandRows.map((r) => {
                  const isYou = r.sessionId === currentSessionId;
                  return (
                    <tr
                      key={r.id}
                      style={{
                        background: isYou ? 'var(--you-fill)' : undefined,
                        borderLeft: isYou ? '4px solid var(--you)' : undefined,
                      }}
                    >
                      <td className="t-mono" style={{ fontWeight: 700 }}>
                        {r.rank === 1 && r.partial === 0 ? '👑 #1' : `#${r.rank}`}
                      </td>
                      <td className="t-body-strong">
                        {r.nickname}
                        {r.rank === 1 && r.partial === 0 && (
                          <span
                            className="t-micro"
                            style={{
                              marginLeft: 'var(--sp-3)',
                              padding: '2px 8px',
                              borderRadius: 'var(--r-pill)',
                              background: 'var(--algo-fill)',
                              color: 'var(--algo-strong)',
                            }}
                          >
                            GRAND BRAINIAC
                          </span>
                        )}
                        {r.partial === 1 && (
                          <span
                            className="t-micro"
                            style={{
                              marginLeft: 'var(--sp-3)',
                              padding: '2px 8px',
                              borderRadius: 'var(--r-pill)',
                              background: 'var(--warn-fill)',
                              color: 'var(--warn)',
                            }}
                          >
                            PARTIAL
                          </span>
                        )}
                        {isYou && (
                          <span className="t-micro" style={{ marginLeft: 'var(--sp-2)', color: 'var(--you)' }}>
                            (YOU)
                          </span>
                        )}
                      </td>
                      <td className="t-micro" style={{ color: 'var(--ink-muted)' }}>{r.category}</td>
                      <td className="t-micro" style={{ color: 'var(--ink-muted)' }}>{r.difficulty}</td>
                      <td className="t-mono-lg">{r.total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="t-micro">#</th>
                  <th className="t-micro">PLAYER</th>
                  <th className="t-micro">CAT</th>
                  <th className="t-micro" data-sorted="true">SCORE</th>
                  <th className="t-micro">TIME</th>
                </tr>
              </thead>
              <tbody>
                {gameRows.map((r) => {
                  const isYou = r.sessionId === currentSessionId;
                  return (
                    <tr
                      key={r.id}
                      style={{
                        background: isYou ? 'var(--you-fill)' : undefined,
                        borderLeft: isYou ? '4px solid var(--you)' : undefined,
                      }}
                    >
                      <td className="t-mono" style={{ fontWeight: 700 }}>#{r.rank}</td>
                      <td className="t-body-strong">
                        {r.nickname}
                        {isYou && (
                          <span className="t-micro" style={{ marginLeft: 'var(--sp-2)', color: 'var(--you)' }}>
                            (YOU)
                          </span>
                        )}
                      </td>
                      <td className="t-micro" style={{ color: 'var(--ink-muted)' }}>{r.category}</td>
                      <td className="t-mono-lg">{r.score}</td>
                      <td className="t-mono" style={{ color: 'var(--ink-soft)' }}>{formatDuration(r.timeMs)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      <div className="t-caption" style={{ color: 'var(--ink-muted)', textAlign: 'center' }}>
        {stats.playersToday} players today · {stats.gamesPlayed} games played
      </div>
    </div>
  );
}
