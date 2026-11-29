import { useEffect, useMemo, useState } from 'react';
import { COPY } from '@/content/copy';
import {
  fetchGameBoard,
  fetchGrandBoard,
  type BoardStats,
  type GameBoardEntry,
  type GrandBoardEntry,
} from '@/data/api';
import { GAMES_BY_ID } from '@/games/index';
import type { Difficulty, GameId } from '@/games/types';
import { BrainMarkIcon } from '@/shell/icons';
import { Button, Chip, EmptyState } from '@/shell/ui/components';
import { useSessionStore } from '@/state/session';
import './hall.css';

type BoardTab = 'grand' | GameId;

interface NormalizedRow {
  key: string | number;
  rank: number;
  sessionId: string;
  nickname: string;
  category: string;
  score: number;
  secondaryLabel: string;
  secondaryValue: string;
  isChampion: boolean;
  isPartial: boolean;
}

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

function normalizeGrandRows(rows: GrandBoardEntry[]): NormalizedRow[] {
  return rows.map((r) => ({
    key: r.id,
    rank: r.rank,
    sessionId: r.sessionId,
    nickname: r.nickname,
    category: r.category,
    score: r.total,
    secondaryLabel: 'TIER',
    secondaryValue: r.difficulty,
    isChampion: r.rank === 1 && r.partial === 0,
    isPartial: r.partial === 1,
  }));
}

function normalizeGameRows(rows: GameBoardEntry[]): NormalizedRow[] {
  return rows.map((r) => ({
    key: r.id,
    rank: r.rank,
    sessionId: r.sessionId,
    nickname: r.nickname,
    category: r.category,
    score: r.score,
    secondaryLabel: 'TIME',
    secondaryValue: formatDuration(r.timeMs),
    isChampion: r.rank === 1,
    isPartial: false,
  }));
}

function TabIcon({ tab }: { tab: BoardTab }) {
  if (tab === 'grand') {
    return <BrainMarkIcon size={16} />;
  }
  const Icon = GAMES_BY_ID[tab].icon;
  return <Icon size={16} />;
}

function PodiumCard({
  row,
  isYou,
  topScore,
}: {
  row: NormalizedRow;
  isYou: boolean;
  topScore: number;
}) {
  const rankLabel =
    row.rank === 1 ? '👑 #1 LEADER' : row.rank === 2 ? '🥈 #2' : '🥉 #3';
  const ratio = topScore > 0 ? Math.min(100, Math.round((row.score / topScore) * 100)) : 100;

  return (
    <div
      className="hall-podium-card"
      data-rank={row.rank}
      data-you={isYou ? 'true' : undefined}
    >
      <div className="hall-podium-top">
        <span className="hall-rank-badge" data-rank={row.rank}>
          {rankLabel}
        </span>
        <div className="hall-podium-meta">
          {row.isChampion && row.secondaryLabel === 'TIER' && (
            <span className="hall-pill hall-pill-algo">GRAND BRAINIAC</span>
          )}
          {row.isPartial && <span className="hall-pill hall-pill-warn">PARTIAL</span>}
          {isYou && <span className="hall-pill hall-pill-you">YOU</span>}
        </div>
      </div>

      <div className="hall-podium-player">
        <span className="hall-podium-name" title={row.nickname}>
          {row.nickname}
        </span>
      </div>

      <div className="hall-podium-score-row">
        <span className="hall-podium-score">{row.score.toLocaleString()}</span>
        <div className="hall-podium-meta">
          <span className="hall-pill">{row.category}</span>
          <span className="hall-pill">
            {row.secondaryLabel === 'TIME' ? row.secondaryValue : row.secondaryValue}
          </span>
        </div>
      </div>

      <div className="hall-mini-bar" style={{ width: '100%' }}>
        <div
          className="hall-mini-bar-fill"
          data-you={isYou ? 'true' : undefined}
          style={{ width: `${ratio}%` }}
        />
      </div>
    </div>
  );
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

  const rows = useMemo(
    () => (tab === 'grand' ? normalizeGrandRows(grandRows) : normalizeGameRows(gameRows)),
    [tab, grandRows, gameRows],
  );

  const topScore = rows[0]?.score ?? 0;
  const podiumRows = rows.slice(0, 3);
  const tableRows = rows.length > 3 ? rows.slice(3) : [];
  const podiumVisualOrder =
    podiumRows.length === 3 ? [podiumRows[1], podiumRows[0], podiumRows[2]] : podiumRows;

  const boardSubtitle =
    tab === 'grand'
      ? 'Full 5-Game Gauntlet Standings'
      : `${GAMES_BY_ID[tab].name} · ${GAMES_BY_ID[tab].algorithmTag}`;

  return (
    <div className="hall-wrap">
      {/* Header Card */}
      <div className="ui-card" style={{ padding: 'var(--sp-4) var(--sp-5)' }}>
        <div className="hall-header">
          <div className="hall-title-group">
            <div className="hall-crown-badge" aria-hidden="true">
              <TabIcon tab={tab} />
            </div>
            <div>
              <h1 className="t-h2" style={{ fontSize: 26, lineHeight: '32px' }}>
                HALL OF BRAINIACS
              </h1>
              <p className="t-caption" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                {boardSubtitle}
              </p>
            </div>
          </div>

          <div className="hall-header-right">
            <div className="hall-telemetry">
              <div className="hall-stat-pill">
                <span className="hall-stat-pill-label">Players Today</span>
                <span className="hall-stat-pill-val">{stats.playersToday}</span>
              </div>
              <div className="hall-stat-pill">
                <span className="hall-stat-pill-label">Games Played</span>
                <span className="hall-stat-pill-val">{stats.gamesPlayed}</span>
              </div>
              {topScore > 0 && (
                <div className="hall-stat-pill">
                  <span className="hall-stat-pill-label">Top Score</span>
                  <span className="hall-stat-pill-val" style={{ color: 'var(--algo-strong)' }}>
                    {topScore.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
              <Button variant="secondary" style={{ height: 46, padding: '0 18px' }} onClick={onBack}>
                ← Back
              </Button>
              <Button variant="primary" style={{ height: 46, padding: '0 22px' }} onClick={onNextPlayer}>
                NEXT PLAYER
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Six Tabs + Difficulty Segmented Toggle */}
      <div className="hall-filters">
        <div className="hall-tabs">
          {TABS.map((t) => (
            <Chip
              key={t.id}
              selected={tab === t.id}
              className="hall-tab-chip"
              onClick={() => setTab(t.id)}
            >
              <TabIcon tab={t.id} />
              <span>{t.label}</span>
            </Chip>
          ))}
        </div>

        {tab !== 'grand' && (
          <div className="hall-diff-group" role="group" aria-label="Difficulty filter">
            {COPY.difficulties.map((d) => (
              <button
                key={d.id}
                type="button"
                className="hall-diff-btn"
                data-selected={difficulty === d.id ? 'true' : 'false'}
                onClick={() => setDifficulty(d.id)}
              >
                {d.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Body: Loading, Empty, or Podium + Rankings Table */}
      {loading ? (
        <div className="hall-table-card">
          <div className="hall-loading" aria-busy="true" aria-label="Loading leaderboard">
            <div className="hall-skeleton-row" />
            <div className="hall-skeleton-row" />
            <div className="hall-skeleton-row" />
          </div>
        </div>
      ) : rows.length === 0 ? (
        <div className="hall-table-card">
          <EmptyState
            title="NO SCORES YET"
            body="Be the first name on the board."
            actionLabel="PLAY NOW"
            onAction={onNextPlayer}
          />
        </div>
      ) : (
        <>
          <div className="hall-podium">
            {podiumVisualOrder.map((row) => (
              <PodiumCard
                key={row.key}
                row={row}
                isYou={row.sessionId === currentSessionId}
                topScore={topScore}
              />
            ))}
          </div>

          {tableRows.length > 0 && (
            <div className="hall-table-card">
              <div className="hall-table-scroll">
                <table className="ui-table hall-table">
                  <thead>
                    <tr>
                      <th className="t-micro" style={{ width: 90 }}>RANK</th>
                      <th className="t-micro">PLAYER</th>
                      <th className="t-micro" style={{ width: 120 }}>CAT</th>
                      <th className="t-micro" style={{ width: 120 }}>
                        {tab === 'grand' ? 'TIER' : 'TIME'}
                      </th>
                      <th className="t-micro" data-sorted="true" style={{ width: 220 }}>
                        {tab === 'grand' ? 'TOTAL' : 'SCORE'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((r) => {
                      const isYou = r.sessionId === currentSessionId;
                      const ratio = topScore > 0 ? Math.min(100, Math.round((r.score / topScore) * 100)) : 0;
                      return (
                        <tr
                          key={r.key}
                          style={{
                            background: isYou ? 'var(--you-fill)' : undefined,
                            borderLeft: isYou ? '4px solid var(--you)' : undefined,
                          }}
                        >
                          <td className="t-mono" style={{ fontWeight: 700, color: 'var(--ink-soft)' }}>
                            #{r.rank}
                          </td>
                          <td className="t-body-strong">
                            <span>{r.nickname}</span>
                            {r.isPartial && (
                              <span className="hall-pill hall-pill-warn" style={{ marginLeft: 'var(--sp-2)' }}>
                                PARTIAL
                              </span>
                            )}
                            {isYou && (
                              <span className="hall-pill hall-pill-you" style={{ marginLeft: 'var(--sp-2)' }}>
                                YOU
                              </span>
                            )}
                          </td>
                          <td>
                            <span className="hall-pill">{r.category}</span>
                          </td>
                          <td
                            className={tab === 'grand' ? 't-micro' : 't-mono'}
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            {r.secondaryValue}
                          </td>
                          <td>
                            <div className="hall-score-cell">
                              <span className="t-mono-lg" style={{ fontSize: 20, minWidth: 72 }}>
                                {r.score.toLocaleString()}
                              </span>
                              <div className="hall-mini-bar">
                                <div
                                  className="hall-mini-bar-fill"
                                  data-you={isYou ? 'true' : undefined}
                                  style={{ width: `${ratio}%` }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
