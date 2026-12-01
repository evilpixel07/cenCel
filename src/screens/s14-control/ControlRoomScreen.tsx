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
import { Button, Card, Chip, EmptyState, ScoreBar, SearchBar, TextInput } from '@/shell/ui/components';
import { Window } from '@/shell/Window';
import { useConfigStore } from '@/state/config';
import './control.css';

type AdminTab = 'dashboard' | 'scores' | 'boards' | 'settings' | 'export';
type StatusFilter = 'all' | 'active' | 'voided';

const TAB_LABELS: Array<{ id: AdminTab; label: string }> = [
  { id: 'dashboard', label: 'Overview' },
  { id: 'scores', label: 'Scores' },
  { id: 'boards', label: 'Boards' },
  { id: 'settings', label: 'Settings' },
  { id: 'export', label: 'Export' },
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
    <div className="page-band-canvas" style={{ flex: 1 }}>
      <div className="ctrl-wrap">
        {/* Header Card */}
        <div className="ui-card-soft" style={{ padding: 'var(--sp-xl)' }}>
          <div className="ctrl-header">
            <div className="ctrl-title-group">
              <div className="ctrl-badge-icon" aria-hidden="true">
                <KeyIcon size={20} />
              </div>
              <div>
                <span className="t-caption-md" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                  Control Room
                </span>
                <h1 className="t-heading-xl">Stall Operations</h1>
              </div>
            </div>

            <div className="ctrl-header-right">
              <span className="ctrl-status-pill">
                <span className="ctrl-status-dot" />
                System online
              </span>
              {dash && (
                <span className="t-body-sm t-tabular" style={{ color: 'var(--mute)' }}>
                  v{dash.version} · {dash.freeMb} MB free
                </span>
              )}
              <Button variant="secondary" onClick={() => void refreshData()}>
                Refresh
              </Button>
              <Button
                variant="primary"
                onClick={async () => {
                  await adminLogout();
                  onExit();
                }}
              >
                Log out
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
          <span className="t-body-sm" style={{ color: 'var(--mute)' }}>
            {scores.length} loaded records
          </span>
        </div>

        {/* Main Content */}
        <div className="ctrl-body">
          {tab === 'dashboard' && dash && (
            <>
              <div className="ctrl-kpi-grid">
                <div className="ctrl-kpi-card">
                  <span className="t-caption-md" style={{ color: 'var(--mute)' }}>Total sessions</span>
                  <span className="ctrl-kpi-val">{dash.sessions}</span>
                  <span className="t-body-sm" style={{ color: 'var(--mute)' }}>Registered player runs</span>
                </div>

                <div className="ctrl-kpi-card">
                  <span className="t-caption-md" style={{ color: 'var(--mute)' }}>Games played</span>
                  <span className="ctrl-kpi-val">{dash.games}</span>
                  <span className="t-body-sm" style={{ color: 'var(--mute)' }}>Completed puzzle attempts</span>
                </div>

                <div className="ctrl-kpi-card">
                  <span className="t-caption-md" style={{ color: 'var(--mute)' }}>Solve rate</span>
                  <span className="ctrl-kpi-val">{dash.solveRate}%</span>
                  <ScoreBar who="you" ratio={dash.solveRate / 100} />
                </div>

                <div className="ctrl-kpi-card">
                  <span className="t-caption-md" style={{ color: 'var(--mute)' }}>Top score</span>
                  <span className="ctrl-kpi-val" style={{ color: 'var(--accent-purple)' }}>
                    {dash.topScore.toLocaleString()}
                  </span>
                  <span className="t-body-sm" style={{ color: 'var(--mute)' }}>Highest single-game score</span>
                </div>
              </div>

              <div className="ctrl-dash-split">
                <Card>
                  <div className="ctrl-panel-head">
                    <h2 className="t-heading-md">Recent score submissions</h2>
                    <Button variant="ghost" onClick={() => setTab('scores')}>
                      View all →
                    </Button>
                  </div>

                  {scores.length === 0 ? (
                    <p className="t-body-sm" style={{ color: 'var(--mute)', margin: 0 }}>
                      No score submissions recorded yet.
                    </p>
                  ) : (
                    <div className="ctrl-activity-list">
                      {scores.slice(0, 6).map((s) => (
                        <div key={s.id} className="ctrl-activity-row">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-md)' }}>
                            <GameIconBadge gameId={s.gameId} />
                            <div>
                              <div className="t-body-sm-strong">{s.nickname}</div>
                              <div className="t-caption-sm" style={{ color: 'var(--mute)' }}>
                                {s.gameId} · {s.difficulty}
                              </div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-md)' }}>
                            <span className={`ctrl-pill ${s.voided ? 'ctrl-pill-voided' : 'ctrl-pill-active'}`}>
                              {s.voided ? 'Voided' : 'Active'}
                            </span>
                            <span className="t-heading-md t-tabular">
                              {s.score.toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>

                <Card soft>
                  <div className="ctrl-panel-head">
                    <h2 className="t-heading-md">System &amp; quick actions</h2>
                  </div>

                  <div className="ctrl-sys-list">
                    <div className="ctrl-sys-item">
                      <span className="t-body-sm" style={{ color: 'var(--mute)' }}>App version</span>
                      <span className="t-body-sm-strong t-tabular">v{dash.version}</span>
                    </div>
                    <div className="ctrl-sys-item">
                      <span className="t-body-sm" style={{ color: 'var(--mute)' }}>Free storage</span>
                      <span className="t-body-sm-strong t-tabular">{dash.freeMb} MB</span>
                    </div>
                    <div className="ctrl-sys-item">
                      <span className="t-body-sm" style={{ color: 'var(--mute)' }}>Database</span>
                      <span
                        className="t-caption-md"
                        style={{
                          maxWidth: 200,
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

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--sp-sm)', marginTop: 'var(--sp-lg)' }}>
                    <Button variant="secondary" onClick={() => setTab('scores')}>
                      Moderate
                    </Button>
                    <Button variant="secondary" onClick={() => setTab('export')}>
                      Export CSV
                    </Button>
                    <Button variant="secondary" onClick={() => setTab('settings')}>
                      Settings
                    </Button>
                    <Button variant="danger" onClick={() => setTab('boards')}>
                      Reset boards
                    </Button>
                  </div>
                </Card>
              </div>
            </>
          )}

          {tab === 'scores' && (
            <Card>
              <div className="ctrl-toolbar">
                <div style={{ display: 'flex', gap: 'var(--sp-sm)', flexWrap: 'wrap' }}>
                  <Chip selected={gameFilter === 'all'} onClick={() => setGameFilter('all')}>
                    All games
                  </Chip>
                  {GAME_REGISTRY.map((g) => (
                    <Chip key={g.id} selected={gameFilter === g.id} onClick={() => setGameFilter(g.id)}>
                      <GameIconBadge gameId={g.id} />
                      <span>{g.name}</span>
                    </Chip>
                  ))}
                </div>

                <div style={{ display: 'flex', gap: 'var(--sp-sm)', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ width: 220 }}>
                    <SearchBar
                      value={searchQuery}
                      onChange={setSearchQuery}
                      placeholder="Search player…"
                      aria-label="Search player scores"
                    />
                  </div>
                  {(['all', 'active', 'voided'] as const).map((st) => (
                    <Chip key={st} selected={statusFilter === st} onClick={() => setStatusFilter(st)}>
                      {st[0].toUpperCase() + st.slice(1)}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="ctrl-table-card">
                <div className="ctrl-table-scroll">
                  {filteredScores.length === 0 ? (
                    <EmptyState
                      title="No matching scores"
                      body="Adjust the game, status, or search filter."
                    />
                  ) : (
                    <table className="ui-table ctrl-table">
                      <thead>
                        <tr>
                          <th>Player</th>
                          <th>Game</th>
                          <th>Tier</th>
                          <th>Score</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredScores.map((s) => (
                          <tr key={s.id} style={{ opacity: s.voided ? 0.6 : 1 }}>
                            <td className="t-body-strong">{s.nickname}</td>
                            <td>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--sp-sm)' }}>
                                <GameIconBadge gameId={s.gameId} />
                                <span>{s.gameId}</span>
                              </span>
                            </td>
                            <td>
                              <span className="ctrl-pill">{s.difficulty}</span>
                            </td>
                            <td className="t-body-strong t-tabular">
                              {s.score.toLocaleString()}
                            </td>
                            <td>
                              <span className={`ctrl-pill ${s.voided ? 'ctrl-pill-voided' : 'ctrl-pill-active'}`}>
                                {s.voided ? 'Voided' : 'Active'}
                              </span>
                            </td>
                            <td>
                              <div style={{ display: 'flex', gap: 'var(--sp-sm)' }}>
                                <Button
                                  variant="secondary"
                                  onClick={async () => {
                                    await adminVoidScore(s.id, !s.voided);
                                    void refreshData();
                                  }}
                                >
                                  {s.voided ? 'Restore' : 'Void'}
                                </Button>
                                <Button
                                  variant="ghost"
                                  onClick={async () => {
                                    await adminRedactSession(s.sessionId);
                                    void refreshData();
                                  }}
                                >
                                  Redact name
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
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xl)' }}>
              <div className="ctrl-boards-grid">
                {GAME_REGISTRY.map((g) => {
                  const Icon = g.icon;
                  return (
                    <div key={g.id} className="ctrl-board-tile">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-md)' }}>
                        <div className="ui-pin-avatar" style={{ width: 44, height: 44 }}>
                          <Icon size={22} />
                        </div>
                        <div>
                          <div className="t-body-strong">{g.name}</div>
                          <div className="t-caption-md" style={{ color: 'var(--mute)' }}>
                            {g.algorithm} · {g.complexity}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="danger"
                        onClick={() => setClearModal({ scope: 'game', gameId: g.id, label: `Clear ${g.name}` })}
                      >
                        Clear {g.name}
                      </Button>
                    </div>
                  );
                })}

                <div className="ctrl-board-tile">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-md)' }}>
                    <div className="ui-pin-avatar" style={{ width: 44, height: 44, background: 'var(--algo-fill)', color: 'var(--accent-purple)' }}>
                      <BrainMarkIcon size={22} />
                    </div>
                    <div>
                      <div className="t-body-strong">Grand Brainiac</div>
                      <div className="t-caption-md" style={{ color: 'var(--mute)' }}>
                        5-Game Gauntlet Standings
                      </div>
                    </div>
                  </div>
                  <Button
                    variant="danger"
                    onClick={() => setClearModal({ scope: 'grand', label: 'Clear Grand Brainiac Board' })}
                  >
                    Clear Grand Brainiac
                  </Button>
                </div>
              </div>

              <div className="ctrl-danger-banner">
                <div>
                  <div className="t-heading-md" style={{ color: 'var(--error)' }}>
                    Full arcade reset
                  </div>
                  <p className="t-body-sm" style={{ margin: 'var(--sp-xxs) 0 0' }}>
                    Permanently removes every session, score, and gauntlet run from the local database.
                  </p>
                </div>
                <Button
                  variant="danger"
                  confirm
                  onClick={() => setClearModal({ scope: 'all', label: 'Clear ALL Scores & Sessions' })}
                >
                  Clear all scores
                </Button>
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <form onSubmit={handleSaveSettings} className="ctrl-settings-grid">
              <Card>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
                  <h2 className="t-heading-md">Kiosk behavior</h2>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xs)' }}>
                    <label className="t-body-sm-strong" htmlFor="cfg-idle">
                      Attract idle timeout (seconds)
                    </label>
                    <TextInput
                      id="cfg-idle"
                      type="number"
                      min={10}
                      max={300}
                      value={idleSec}
                      onChange={(e) => setIdleSec(Number(e.target.value))}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xs)' }}>
                    <label className="t-body-sm-strong" htmlFor="cfg-max">
                      Max scores per board
                    </label>
                    <TextInput
                      id="cfg-max"
                      type="number"
                      min={10}
                      max={500}
                      value={maxBoard}
                      onChange={(e) => setMaxBoard(Number(e.target.value))}
                    />
                  </div>
                </div>
              </Card>

              <Card soft>
                <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 'var(--sp-lg)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
                    <h2 className="t-heading-md">Security &amp; audio</h2>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-xs)' }}>
                      <label className="t-body-sm-strong" htmlFor="cfg-pin">
                        New admin PIN (optional, min 4 chars)
                      </label>
                      <TextInput
                        id="cfg-pin"
                        type="password"
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value)}
                        placeholder="Leave blank to keep current PIN"
                      />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '12px 16px',
                        background: 'var(--canvas)',
                        border: '1px solid var(--hairline)',
                        borderRadius: 'var(--r-md)',
                      }}
                    >
                      <div>
                        <div className="t-body-sm-strong">Sound effects</div>
                        <div className="t-caption-sm">Arcade UI &amp; game feedback audio</div>
                      </div>
                      <Chip selected={soundSetting} onClick={() => setSoundSetting((v) => !v)}>
                        {soundSetting ? 'On' : 'Off'}
                      </Chip>
                    </div>
                  </div>

                  <Button type="submit" variant="primary">
                    Save settings
                  </Button>
                </div>
              </Card>
            </form>
          )}

          {tab === 'export' && (
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)', alignItems: 'flex-start' }}>
                <div>
                  <span className="t-caption-md" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                    Data snapshot
                  </span>
                  <h2 className="t-heading-xl" style={{ marginTop: 'var(--sp-xxs)' }}>
                    Export scores CSV
                  </h2>
                </div>
                <p className="t-body-md" style={{ margin: 0, maxWidth: 640 }}>
                  Writes a sanitised CSV snapshot of all recorded sessions and scores ({dash?.sessions ?? 0} sessions, {dash?.games ?? 0} games) to the local exports folder.
                </p>
                <Button variant="primary" onClick={() => void handleExport()}>
                  Export CSV now
                </Button>
                {exportPath && (
                  <div
                    style={{
                      padding: '12px 16px',
                      borderRadius: 'var(--r-md)',
                      background: 'var(--success-pale)',
                      color: 'var(--success-deep)',
                    }}
                  >
                    <span className="t-body-sm-strong">Exported to {exportPath}</span>
                  </div>
                )}
              </div>
            </Card>
          )}
        </div>

        {/* Typed CLEAR confirm modal */}
        {clearModal && (
          <div className="ui-modal-scrim">
            <Window title="Clear scores?" onClose={() => { setClearModal(null); setClearInput(''); }} width={460}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-lg)' }}>
                <p className="t-body-md" style={{ margin: 0 }}>
                  <strong>{clearModal.label}</strong> — Type <strong>CLEAR</strong> to confirm. This cannot be undone.
                </p>
                <TextInput
                  type="text"
                  value={clearInput}
                  onChange={(e) => setClearInput(e.target.value)}
                  placeholder="CLEAR"
                />
                <div style={{ display: 'flex', gap: 'var(--sp-md)', justifyContent: 'flex-end' }}>
                  <Button variant="secondary" onClick={() => { setClearModal(null); setClearInput(''); }}>
                    Cancel
                  </Button>
                  <Button
                    variant="danger"
                    confirm
                    disabled={clearInput !== 'CLEAR'}
                    onClick={() => void handleClearConfirm()}
                  >
                    Confirm clear
                  </Button>
                </div>
              </div>
            </Window>
          </div>
        )}
      </div>
    </div>
  );
}
