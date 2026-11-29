import { useCallback, useEffect, useState } from 'react';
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
import { GAME_REGISTRY } from '@/games/index';
import { useConfigStore } from '@/state/config';
import { useToastStore } from '@/shell/Toast';
import { Button, Card, Chip, StatTile } from '@/shell/ui/components';
import { Window } from '@/shell/Window';

type AdminTab = 'dashboard' | 'scores' | 'boards' | 'settings' | 'export';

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
    <div style={{ width: '100%', maxWidth: 'min(1200px, 95vw)', height: '100%', display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <div>
          <span className="t-micro" style={{ color: 'var(--brand-strong)' }}>CONTROL ROOM</span>
          <h1 className="t-h1">Stall Operations</h1>
        </div>
        <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
          <Button
            variant="secondary"
            onClick={async () => {
              await adminLogout();
              onExit();
            }}
          >
            LOG OUT &amp; EXIT
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
        {(['dashboard', 'scores', 'boards', 'settings', 'export'] as const).map((t) => (
          <Chip key={t} selected={tab === t} onClick={() => setTab(t)}>
            {t.toUpperCase()}
          </Chip>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        {tab === 'dashboard' && dash && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 'var(--sp-4)' }}>
            <StatTile label="SESSIONS" value={dash.sessions} />
            <StatTile label="GAMES" value={dash.games} />
            <StatTile label="SOLVE RATE" value={`${dash.solveRate}%`} />
            <StatTile label="TOP SCORE" value={dash.topScore} />
          </div>
        )}

        {tab === 'scores' && (
          <Card>
            <div style={{ display: 'flex', gap: 'var(--sp-2)', marginBottom: 'var(--sp-4)', flexWrap: 'wrap' }}>
              <Chip selected={gameFilter === 'all'} onClick={() => setGameFilter('all')}>ALL GAMES</Chip>
              {GAME_REGISTRY.map((g) => (
                <Chip key={g.id} selected={gameFilter === g.id} onClick={() => setGameFilter(g.id)}>
                  {g.name}
                </Chip>
              ))}
            </div>

            <div style={{ maxHeight: 'calc(100vh - 360px)', overflowY: 'auto' }}>
              <table className="ui-table">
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
                  {scores.map((s) => (
                    <tr key={s.id} style={{ opacity: s.voided ? 0.55 : 1 }}>
                      <td className="t-body-strong">{s.nickname}</td>
                      <td className="t-caption">{s.gameId}</td>
                      <td className="t-micro">{s.difficulty}</td>
                      <td className="t-mono">{s.score}</td>
                      <td className="t-micro" style={{ color: s.voided ? 'var(--danger)' : 'var(--success)' }}>
                        {s.voided ? 'VOIDED' : 'ACTIVE'}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 'var(--sp-2)' }}>
                          <Button
                            variant="ghost"
                            onClick={async () => {
                              await adminVoidScore(s.id, !s.voided);
                              void refreshData();
                            }}
                          >
                            {s.voided ? 'restore' : 'void'}
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={async () => {
                              await adminRedactSession(s.sessionId);
                              void refreshData();
                            }}
                          >
                            redact name
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {tab === 'boards' && (
          <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <h2 className="t-h2">Clear Leaderboards</h2>
              <div style={{ display: 'flex', gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
                {GAME_REGISTRY.map((g) => (
                  <Button
                    key={g.id}
                    variant="danger"
                    onClick={() => setClearModal({ scope: 'game', gameId: g.id, label: `Clear ${g.name}` })}
                  >
                    Clear {g.name}
                  </Button>
                ))}
                <Button
                  variant="danger"
                  onClick={() => setClearModal({ scope: 'grand', label: 'Clear Grand Brainiac Board' })}
                >
                  Clear Grand Brainiac
                </Button>
                <Button
                  variant="danger"
                  confirm
                  onClick={() => setClearModal({ scope: 'all', label: 'Clear ALL Scores & Sessions' })}
                >
                  Clear ALL Scores
                </Button>
              </div>
            </div>
          </Card>
        )}

        {tab === 'settings' && (
          <Card>
            <form onSubmit={handleSaveSettings} style={{ maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
              <div>
                <label className="t-micro" htmlFor="cfg-idle" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>
                  ATTRACT IDLE TIMEOUT (SECONDS)
                </label>
                <input
                  id="cfg-idle"
                  type="number"
                  min={10}
                  max={300}
                  value={idleSec}
                  onChange={(e) => setIdleSec(Number(e.target.value))}
                  className="t-mono"
                  style={{ width: '100%', height: 44, padding: '0 12px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <div>
                <label className="t-micro" htmlFor="cfg-max" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>
                  MAX SCORES PER BOARD
                </label>
                <input
                  id="cfg-max"
                  type="number"
                  min={10}
                  max={500}
                  value={maxBoard}
                  onChange={(e) => setMaxBoard(Number(e.target.value))}
                  className="t-mono"
                  style={{ width: '100%', height: 44, padding: '0 12px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <div>
                <label className="t-micro" htmlFor="cfg-pin" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>
                  NEW ADMIN PIN (OPTIONAL, MIN 4 CHARS)
                </label>
                <input
                  id="cfg-pin"
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="Leave blank to keep current PIN"
                  className="t-mono"
                  style={{ width: '100%', height: 44, padding: '0 12px', borderRadius: 'var(--r-sm)', border: '1px solid var(--border-strong)' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="t-micro">SOUND EFFECTS</span>
                <Chip selected={soundSetting} onClick={() => setSoundSetting((v) => !v)}>
                  {soundSetting ? 'ON' : 'OFF'}
                </Chip>
              </div>

              <Button type="submit" variant="primary">SAVE SETTINGS</Button>
            </form>
          </Card>
        )}

        {tab === 'export' && (
          <Card>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)', alignItems: 'flex-start' }}>
              <h2 className="t-h2">Export Scores CSV</h2>
              <p className="t-body" style={{ color: 'var(--ink-soft)', margin: 0 }}>
                Writes a sanitised CSV snapshot of all sessions and scores to the local exports folder.
              </p>
              <Button variant="primary" onClick={() => void handleExport()}>
                EXPORT CSV NOW
              </Button>
              {exportPath && (
                <p className="t-mono" style={{ color: 'var(--success)', margin: 0 }}>
                  Exported to {exportPath}
                </p>
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Footer */}
      {dash && (
        <div className="t-mono" style={{ fontSize: 13, color: 'var(--ink-muted)', textAlign: 'center' }}>
          v{dash.version} · db {dash.dbPath} · {dash.freeMb} MB free
        </div>
      )}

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
