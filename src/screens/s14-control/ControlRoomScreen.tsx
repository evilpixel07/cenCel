import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  adminClearBoard,
  adminDashboard,
  adminExportCsv,
  adminGetSettings,
  adminListScores,
  adminLogout,
  adminRedactSession,
  adminSaveSettings,
  adminVoidScore,
  type AdminDashboard,
  type AdminScoreRow,
} from '@/data/api';
import { GAMES_BY_ID, GAME_REGISTRY } from '@/games/index';
import type { GameId } from '@/games/types';
import { BrainMarkIcon, KeyIcon } from '@/shell/icons';
import { useToastStore } from '@/shell/Toast';
import { Button, Card, Chip, EmptyState, ScoreBar } from '@/shell/ui/components';
import { Window } from '@/shell/Window';
import { useConfigStore } from '@/state/config';
import './control.css';

type AdminTab = 'dashboard' | 'scores' | 'boards' | 'settings' | 'export';
type StatusFilter = 'all' | 'active' | 'voided';

const TAB_LABELS: Array<{ id: AdminTab; label: string }> = [
  { id: 'dashboard', label: 'OVERVIEW' },
  { id: 'scores', label: 'SCORES' },
  { id: 'boards', label: 'BOARDS' },
  { id: 'settings', label: 'SETTINGS' },
  { id: 'export', label: 'EXPORT' },
];

function GameIconBadge({ gameId }: { gameId: string }) {
  const meta = GAMES_BY_ID[gameId as GameId];
  if (!meta) return <BrainMarkIcon size={16} />;
  const Icon = meta.icon;
  return <Icon size={16} />;
}

export function ControlRoomScreen({
  onExit,
  onUnauthorized,
}: {
  onExit: () => void;
  onUnauthorized: () => void;
}) {
  const pushToast = useToastStore((s) => s.push);
  const setIdleTimeoutMs = useConfigStore((s) => s.setIdleTimeoutMs);
  const soundEnabledGlobal = useConfigStore((s) => s.soundEnabled);
  const toggleSoundGlobal = useConfigStore((s) => s.toggleSound);

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [dash, setDash] = useState<AdminDashboard | null>(null);
  const [scores, setScores] = useState<AdminScoreRow[]>([]);
  const [gameFilter, setGameFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [clearModal, setClearModal] = useState<{
    scope: 'game' | 'grand' | 'all';
    gameId?: string;
    label: string;
  } | null>(null);
  const [clearInput, setClearInput] = useState('');

  const [idleSec, setIdleSec] = useState(45);
  const [soundSetting, setSoundSetting] = useState(soundEnabledGlobal);
  const [maxBoard, setMaxBoard] = useState(100);
  const [newPin, setNewPin] = useState('');
  const [exportPath, setExportPath] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    const d = await adminDashboard();
    if (!d) {
      onUnauthorized();
      return;
    }
    setDash(d);

    const [sc, cfg] = await Promise.all([
      adminListScores(gameFilter, 'all'),
      adminGetSettings(),
    ]);
    setScores(sc);
    if (cfg) {
      setIdleSec(Math.round(cfg.idleTimeoutMs / 1000));
      setSoundSetting(cfg.soundEnabled);
      setMaxBoard(cfg.maxScoresPerBoard);
    }
  }, [gameFilter, onUnauthorized]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  const filteredScores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scores.filter((s) => {
      if (statusFilter === 'active' && s.voided) return false;
      if (statusFilter === 'voided' && !s.voided) return false;
      if (q && !s.nickname.toLowerCase().includes(q) && !s.gameId.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [scores, statusFilter, searchQuery]);

  const handleClearConfirm = async () => {
    if (!clearModal || clearInput !== 'CLEAR') return;
    const ok = await adminClearBoard({
      scope: clearModal.scope,
      gameId: clearModal.gameId,
      confirm: clearInput,
    });
    setClearModal(null);
    setClearInput('');
    if (ok) {
      pushToast({ title: 'Board cleared', body: clearModal.label, tone: 'success' });
      void refreshData();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPin = newPin.trim();
    if (trimmedPin && trimmedPin.length < 4) {
      pushToast({ title: 'PIN too short', body: 'PIN must be at least 4 characters.', tone: 'danger' });
      return;
    }
    const ok = await adminSaveSettings({
      idleTimeoutMs: idleSec * 1000,
      soundEnabled: soundSetting,
      maxScoresPerBoard: maxBoard,
      newPin: trimmedPin || undefined,
    });
    if (ok) {
      setIdleTimeoutMs(idleSec * 1000);
      if (soundSetting !== soundEnabledGlobal) {
        toggleSoundGlobal();
      }
      setNewPin('');
      pushToast({ title: 'Settings saved', tone: 'success' });
    }
  };

  const handleExport = async () => {
    const res = await adminExportCsv();
    if (res) {
      setExportPath(`${res.path} (${res.rows} rows)`);
      pushToast({ title: 'CSV exported', tone: 'success' });
    }
  };

  return (
    <div className="ctrl-wrap">
      {/* Header Card */}
      <div className="ui-card" style={{ padding: 'var(--sp-4) var(--sp-5)' }}>
        <div className="ctrl-header">
          <div className="ctrl-title-group">
            <div className="ctrl-badge-icon" aria-hidden="true">
              <KeyIcon size={22} />
            </div>
            <div>
              <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
                CONTROL ROOM
              </span>
              <h1 className="t-h2" style={{ fontSize: 26, lineHeight: '32px' }}>
                Stall Operations
              </h1>
            </div>
          </div>

          <div className="ctrl-header-right">
            <span className="ctrl-status-pill">
              <span className="ctrl-status-dot" />
              SYSTEM ONLINE
            </span>
            {dash && (
              <span className="t-mono" style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                v{dash.version} · {dash.freeMb} MB free
              </span>
            )}
            <Button
              variant="secondary"
              style={{ height: 44, padding: '0 18px' }}
              onClick={() => void refreshData()}
            >
              ↻ REFRESH
            </Button>
            <Button
              variant="primary"
              style={{ height: 44, padding: '0 20px' }}
              onClick={async () => {
                await adminLogout();
                onExit();
              }}
            >
              LOG OUT &amp; EXIT
            </Button>
          </div>
        </div>
      </div>

      {/* Navigation Strip */}
      <div className="ctrl-nav">
        <div className="ctrl-tabs">
          {TAB_LABELS.map((t) => (
            <Chip key={t.id} selected={tab === t.id} onClick={() => setTab(t.id)}>
              {t.label}
            </Chip>
          ))}
        </div>
        <span className="t-caption" style={{ color: 'var(--ink-muted)' }}>
          {scores.length} loaded records
        </span>
      </div>

      {/* Main Content */}
      <div className="ctrl-body">
        {tab === 'dashboard' && dash && (
          <>
            <div className="ctrl-kpi-grid">
              <div className="ctrl-kpi-card" data-accent="you">
                <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
                  TOTAL SESSIONS
                </span>
                <span className="ctrl-kpi-val">{dash.sessions}</span>
                <span className="t-caption" style={{ color: 'var(--ink-soft)' }}>
                  Registered player runs
                </span>
              </div>

              <div className="ctrl-kpi-card" data-accent="brand">
                <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
                  GAMES PLAYED
                </span>
                <span className="ctrl-kpi-val">{dash.games}</span>
                <span className="t-caption" style={{ color: 'var(--ink-soft)' }}>
                  Completed puzzle attempts
                </span>
              </div>

              <div className="ctrl-kpi-card" data-accent="success">
                <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
                  SOLVE RATE
                </span>
                <span className="ctrl-kpi-val">{dash.solveRate}%</span>
                <ScoreBar who="you" ratio={dash.solveRate / 100} />
              </div>

              <div className="ctrl-kpi-card" data-accent="algo">
                <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
                  TOP SCORE
                </span>
                <span className="ctrl-kpi-val" style={{ color: 'var(--algo-strong)' }}>
                  {dash.topScore.toLocaleString()}
                </span>
                <span className="t-caption" style={{ color: 'var(--ink-soft)' }}>
                  Highest single-game score
                </span>
              </div>
            </div>

            <div className="ctrl-dash-split">
              <Card>
                <div className="ctrl-panel-head">
                  <h2 className="t-h3">Recent Score Submissions</h2>
                  <Button variant="ghost" onClick={() => setTab('scores')}>
                    VIEW ALL →
                  </Button>
                </div>

                {scores.length === 0 ? (
                  <p className="t-caption" style={{ color: 'var(--ink-muted)', margin: 0 }}>
                    No score submissions recorded yet.
                  </p>
                ) : (
                  <div className="ctrl-activity-list">
                    {scores.slice(0, 6).map((s) => (
                      <div key={s.id} className="ctrl-activity-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                          <GameIconBadge gameId={s.gameId} />
                          <div>
                            <div className="t-body-strong" style={{ fontSize: 15, lineHeight: '20px' }}>
                              {s.nickname}
                            </div>
                            <div className="t-micro" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                              {s.gameId} · {s.difficulty}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                          <span className={`ctrl-pill ${s.voided ? 'ctrl-pill-voided' : 'ctrl-pill-active'}`}>
                            {s.voided ? 'VOIDED' : 'ACTIVE'}
                          </span>
                          <span className="t-mono-lg" style={{ fontSize: 18 }}>
                            {s.score.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <div className="ctrl-panel-head">
                  <h2 className="t-h3">System &amp; Quick Actions</h2>
                </div>

                <div className="ctrl-sys-list">
                  <div className="ctrl-sys-item">
                    <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>APP VERSION</span>
                    <span className="t-mono">v{dash.version}</span>
                  </div>
                  <div className="ctrl-sys-item">
                    <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>FREE STORAGE</span>
                    <span className="t-mono">{dash.freeMb} MB</span>
                  </div>
                  <div className="ctrl-sys-item">
                    <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>DATABASE</span>
                    <span
                      className="t-mono"
                      style={{
                        fontSize: 12,
                        color: 'var(--ink-soft)',
                        maxWidth: 220,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                      title={dash.dbPath}
                    >
                      {dash.dbPath}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-2)', marginTop: 'var(--sp-4)' }}>
                  <Button variant="secondary" style={{ height: 42, fontSize: 14 }} onClick={() => setTab('scores')}>
                    MODERATE
                  </Button>
                  <Button variant="secondary" style={{ height: 42, fontSize: 14 }} onClick={() => setTab('export')}>
                    EXPORT CSV
                  </Button>
                  <Button variant="secondary" style={{ height: 42, fontSize: 14 }} onClick={() => setTab('settings')}>
                    SETTINGS
                  </Button>
                  <Button variant="danger" style={{ height: 42, fontSize: 14 }} onClick={() => setTab('boards')}>
                    RESET BOARDS
                  </Button>
                </div>
              </Card>
            </div>
          </>
        )}

        {tab === 'scores' && (
          <Card>
            <div className="ctrl-toolbar">
              <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
                <Chip selected={gameFilter === 'all'} onClick={() => setGameFilter('all')}>
                  ALL GAMES
                </Chip>
                {GAME_REGISTRY.map((g) => (
                  <Chip key={g.id} selected={gameFilter === g.id} onClick={() => setGameFilter(g.id)}>
                    <GameIconBadge gameId={g.id} />
                    <span>{g.name}</span>
                  </Chip>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 'var(--sp-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="search"
                  className="ctrl-search"
                  placeholder="Search player…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search player scores"
                />
                {(['all', 'active', 'voided'] as const).map((st) => (
                  <Chip key={st} selected={statusFilter === st} onClick={() => setStatusFilter(st)}>
                    {st.toUpperCase()}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="ctrl-table-card">
              <div className="ctrl-table-scroll">
                {filteredScores.length === 0 ? (
                  <EmptyState
                    title="NO MATCHING SCORES"
                    body="Adjust the game, status, or search filter."
                  />
                ) : (
                  <table className="ui-table ctrl-table">
                    <thead>
                      <tr>
                        <th className="t-micro">PLAYER</th>
                        <th className="t-micro">GAME</th>
                        <th className="t-micro">TIER</th>
                        <th className="t-micro">SCORE</th>
                        <th className="t-micro">STATUS</th>
                        <th className="t-micro">ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredScores.map((s) => (
                        <tr key={s.id} style={{ opacity: s.voided ? 0.6 : 1 }}>
                          <td className="t-body-strong">{s.nickname}</td>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-2)' }} className="t-caption">
                              <GameIconBadge gameId={s.gameId} />
                              <span>{s.gameId}</span>
                            </span>
                          </td>
                          <td>
                            <span className="ctrl-pill">{s.difficulty}</span>
                          </td>
                          <td className="t-mono-lg" style={{ fontSize: 18 }}>
                            {s.score.toLocaleString()}
                          </td>
                          <td>
                            <span className={`ctrl-pill ${s.voided ? 'ctrl-pill-voided' : 'ctrl-pill-active'}`}>
                              {s.voided ? 'VOIDED' : 'ACTIVE'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                              <Button
                                variant="secondary"
                                style={{ height: 34, padding: '0 12px', fontSize: 13 }}
                                onClick={async () => {
                                  await adminVoidScore(s.id, !s.voided);
                                  void refreshData();
                                }}
                              >
                                {s.voided ? 'Restore' : 'Void'}
                              </Button>
                              <Button
                                variant="ghost"
                                style={{ fontSize: 13 }}
                                onClick={async () => {
                                  await adminRedactSession(s.sessionId);
                                  void refreshData();
                                }}
                              >
                                Redact Name
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </Card>
        )}

        {tab === 'boards' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
            <div className="ctrl-boards-grid">
              {GAME_REGISTRY.map((g) => {
                const Icon = g.icon;
                return (
                  <div key={g.id} className="ctrl-board-tile">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                      <div className="ui-game-card-icon" style={{ width: 46, height: 46 }}>
                        <Icon size={24} />
                      </div>
                      <div>
                        <div className="t-body-strong">{g.name}</div>
                        <div className="t-micro" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                          {g.algorithm} · {g.complexity}
                        </div>
                      </div>
                    </div>
                    <Button
                      variant="danger"
                      style={{ height: 42, fontSize: 14 }}
                      onClick={() => setClearModal({ scope: 'game', gameId: g.id, label: `Clear ${g.name}` })}
                    >
                      Clear {g.name}
                    </Button>
                  </div>
                );
              })}

              <div className="ctrl-board-tile">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                  <div className="ui-game-card-icon" style={{ width: 46, height: 46, background: 'var(--algo-fill)' }}>
                    <BrainMarkIcon size={24} />
                  </div>
                  <div>
                    <div className="t-body-strong">Grand Brainiac</div>
                    <div className="t-micro" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                      5-Game Gauntlet Standings
                    </div>
                  </div>
                </div>
                <Button
                  variant="danger"
                  style={{ height: 42, fontSize: 14 }}
                  onClick={() => setClearModal({ scope: 'grand', label: 'Clear Grand Brainiac Board' })}
                >
                  Clear Grand Brainiac
                </Button>
              </div>
            </div>

            <div className="ctrl-danger-banner">
              <div>
                <div className="t-h3" style={{ color: 'var(--danger)' }}>
                  Full Arcade Reset
                </div>
                <p className="t-caption" style={{ color: 'var(--ink-soft)', margin: 0 }}>
                  Permanently removes every session, score, and gauntlet run from the local database.
                </p>
              </div>
              <Button
                variant="danger"
                confirm
                onClick={() => setClearModal({ scope: 'all', label: 'Clear ALL Scores & Sessions' })}
              >
                Clear ALL Scores
              </Button>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={handleSaveSettings} className="ctrl-settings-grid">
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                <h2 className="t-h3">Kiosk Behavior</h2>

                <div>
                  <label className="t-micro" htmlFor="cfg-idle" style={{ display: 'block', marginBottom: 'var(--sp-1)', color: 'var(--ink-muted)' }}>
                    ATTRACT IDLE TIMEOUT (SECONDS)
                  </label>
                  <input
                    id="cfg-idle"
                    type="number"
                    min={10}
                    max={300}
                    value={idleSec}
                    onChange={(e) => setIdleSec(Number(e.target.value))}
                    className="ctrl-input"
                  />
                </div>

                <div>
                  <label className="t-micro" htmlFor="cfg-max" style={{ display: 'block', marginBottom: 'var(--sp-1)', color: 'var(--ink-muted)' }}>
                    MAX SCORES PER BOARD
                  </label>
                  <input
                    id="cfg-max"
                    type="number"
                    min={10}
                    max={500}
                    value={maxBoard}
                    onChange={(e) => setMaxBoard(Number(e.target.value))}
                    className="ctrl-input"
                  />
                </div>
              </div>
            </Card>

            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 'var(--sp-4)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                  <h2 className="t-h3">Security &amp; Audio</h2>

                  <div>
                    <label className="t-micro" htmlFor="cfg-pin" style={{ display: 'block', marginBottom: 'var(--sp-1)', color: 'var(--ink-muted)' }}>
                      NEW ADMIN PIN (OPTIONAL, MIN 4 CHARS)
                    </label>
                    <input
                      id="cfg-pin"
                      type="password"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      placeholder="Leave blank to keep current PIN"
                      className="ctrl-input"
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 'var(--sp-3) var(--sp-4)',
                      background: 'var(--surface-alt)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--r-sm)',
                    }}
                  >
                    <div>
                      <div className="t-body-strong" style={{ fontSize: 15 }}>Sound Effects</div>
                      <div className="t-caption" style={{ color: 'var(--ink-muted)', fontSize: 13 }}>
                        Arcade UI &amp; game feedback audio
                      </div>
                    </div>
                    <Chip selected={soundSetting} onClick={() => setSoundSetting((v) => !v)}>
                      {soundSetting ? 'ON' : 'OFF'}
                    </Chip>
                  </div>
                </div>

                <Button type="submit" variant="primary">
                  SAVE SETTINGS
                </Button>
              </div>
            </Card>
          </form>
        )}

        {tab === 'export' && (
          <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', alignItems: 'flex-start' }}>
              <div>
                <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>
                  DATA SNAPSHOT
                </span>
                <h2 className="t-h2" style={{ marginTop: 'var(--sp-1)' }}>
                  Export Scores CSV
                </h2>
              </div>
              <p className="t-body" style={{ color: 'var(--ink-soft)', margin: 0, maxWidth: 640 }}>
                Writes a sanitised CSV snapshot of all recorded sessions and scores ({dash?.sessions ?? 0} sessions, {dash?.games ?? 0} games) to the local exports folder.
              </p>
              <Button variant="primary" onClick={() => void handleExport()}>
                EXPORT CSV NOW
              </Button>
              {exportPath && (
                <div
                  style={{
                    padding: 'var(--sp-3) var(--sp-4)',
                    borderRadius: 'var(--r-sm)',
                    background: 'var(--success-fill)',
                    color: 'var(--success)',
                  }}
                >
                  <span className="t-mono" style={{ fontSize: 14 }}>
                    Exported to {exportPath}
                  </span>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Typed CLEAR confirm modal */}
      {clearModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--overlay)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 55,
          }}
        >
          <Window title="CLEAR SCORES?" onClose={() => { setClearModal(null); setClearInput(''); }} width={460}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <p className="t-body" style={{ margin: 0 }}>
                <strong>{clearModal.label}</strong> — Type <code className="t-mono">CLEAR</code> to confirm. This cannot be undone.
              </p>
              <input
                type="text"
                value={clearInput}
                onChange={(e) => setClearInput(e.target.value)}
                placeholder="CLEAR"
                className="t-mono"
                style={{ width: '100%', height: 48, padding: '0 14px', borderRadius: 'var(--r-sm)', border: '2px solid var(--border-strong)' }}
              />
              <div style={{ display: 'flex', gap: 'var(--sp-3)', justifyContent: 'flex-end' }}>
                <Button variant="secondary" onClick={() => { setClearModal(null); setClearInput(''); }}>
                  CANCEL
                </Button>
                <Button
                  variant="danger"
                  confirm
                  disabled={clearInput !== 'CLEAR'}
                  onClick={() => void handleClearConfirm()}
                >
                  CONFIRM CLEAR
                </Button>
              </div>
            </div>
          </Window>
        </div>
      )}
    </div>
  );
}
