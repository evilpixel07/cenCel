import { useCallback, useEffect, useRef, useState } from 'react';
import { GAMES_BY_ID } from '@/games/index';
import { computeScore } from '@/games/shared/scoring';
import { GameShell } from '@/games/shared/GameShell';
import { createSession, submitScore } from '@/data/api';
import { useSessionStore } from '@/state/session';
import { useRunStore } from '@/state/run';
import { Button, Card, Keycap } from '@/shell/ui/components';
import { useToastStore } from '@/shell/Toast';
import { readThemePalette } from '@/games/maze/render';
import {
  buildGoblinsRevealTrace,
  generateGoblins,
  renderGoblinTreasureMap,
  renderGoblinsReveal,
  solveKnapsackDP,
} from './engine';

const MAP_W = 960;
const MAP_H = 580;

export function GoblinsScreen({
  onReveal,
  onQuit,
}: {
  onReveal: () => void;
  onQuit: () => void;
}) {
  const meta = GAMES_BY_ID.goblins;
  const nickname = useSessionStore((s) => s.nickname);
  const category = useSessionStore((s) => s.category);
  const mode = useSessionStore((s) => s.mode);
  const difficulty = useSessionStore((s) => s.difficulty);
  const sessionId = useSessionStore((s) => s.sessionId);
  const setSessionId = useSessionStore((s) => s.setSessionId);
  const setCompletedRun = useRunStore((s) => s.setCompletedRun);
  const pushToast = useToastStore((s) => s.push);

  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [instance, setInstance] = useState(() => generateGoblins(seed, difficulty));
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [finished, setFinished] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const finishedRef = useRef(false);
  const pausedRef = useRef(false);
  const elapsedRef = useRef(0);

  const totalWeight = instance.items
    .filter((i) => selectedIds.includes(i.id))
    .reduce((sum, i) => sum + i.weight, 0);
  const totalValue = instance.items
    .filter((i) => selectedIds.includes(i.id))
    .reduce((sum, i) => sum + i.value, 0);

  const finishGame = useCallback(
    async (solved: boolean, finalIds: number[], finalVal: number, elapsedMs: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setFinished(true);

      const optimal = solveKnapsackDP(instance).optimalValue;
      const eff = optimal > 0 ? finalVal / optimal : 0;
      const score = computeScore({
        solved,
        difficulty,
        efficiencyFactor: eff,
        elapsedMs,
        timeLimitMs: meta.timeLimitMs[difficulty],
      });

      const trace = buildGoblinsRevealTrace(instance, finalIds, finalVal, elapsedMs);
      let activeSessionId = sessionId;
      if (!activeSessionId || activeSessionId.startsWith('local-')) {
        const created = await createSession({
          nickname: nickname || 'GUEST',
          category,
          mode,
          difficulty,
        });
        activeSessionId = created.id;
        setSessionId(activeSessionId);
      }

      const { rank } = await submitScore({
        sessionId: activeSessionId,
        gameId: 'goblins',
        difficulty,
        score,
        solved,
        moves: finalIds.length,
        timeMs: Math.round(elapsedMs),
        optimal,
      });

      setCompletedRun({
        game: meta,
        seed: instance.seed,
        result: {
          solved,
          score,
          moves: finalIds.length,
          timeMs: Math.round(elapsedMs),
          inputs: finalIds,
        },
        trace,
        rank,
        renderReveal: (ctx, w, h, frame) => {
          renderGoblinsReveal(
            ctx,
            w,
            h,
            frame.visual as Parameters<typeof renderGoblinsReveal>[3],
            readThemePalette(),
          );
        },
      });

      onReveal();
    },
    [category, difficulty, instance, meta, mode, nickname, onReveal, sessionId, setCompletedRun, setSessionId],
  );

  const toggleItem = useCallback(
    (id: number, weight: number, paused: boolean) => {
      if (paused || finishedRef.current) return;
      if (selectedIds.includes(id)) {
        setSelectedIds((prev) => prev.filter((x) => x !== id));
      } else if (totalWeight + weight <= instance.capacity) {
        setSelectedIds((prev) => [...prev, id]);
      } else {
        pushToast({ title: 'Bag full!', body: `Limit is ${instance.capacity} kg`, tone: 'warn' });
      }
    },
    [instance.capacity, pushToast, selectedIds, totalWeight],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderGoblinTreasureMap(ctx, MAP_W, MAP_H, instance.items, selectedIds, readThemePalette());
  }, [instance.items, selectedIds]);

  const handleMapClick = (e: React.MouseEvent<HTMLCanvasElement>, paused: boolean) => {
    if (paused || finishedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * MAP_W;
    const cy = ((e.clientY - rect.top) / rect.height) * MAP_H;

    for (const item of instance.items) {
      if (Math.abs(cx - item.x) <= 112 && Math.abs(cy - item.y) <= 49) {
        toggleItem(item.id, item.weight, paused);
        return;
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || finishedRef.current) return;
      const num = Number(e.key);
      if (num >= 1 && num <= instance.items.length) {
        const item = instance.items[num - 1];
        toggleItem(item.id, item.weight, pausedRef.current);
      } else if (e.key === 'Enter' && selectedIds.length > 0) {
        e.preventDefault();
        void finishGame(true, selectedIds, totalValue, elapsedRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [finishGame, instance.items, selectedIds, toggleItem, totalValue]);

  return (
    <GameShell
      meta={meta}
      statLabel="BAG VALUE"
      statValue={`${totalValue} (${totalWeight}/${instance.capacity} kg)`}
      controlsHint={<>Click loot to pack · <Keycap>P</Keycap> pause</>}
      finished={finished}
      onTimeout={(ms) => void finishGame(false, selectedIds, totalValue, ms)}
      onGiveUp={(ms) => void finishGame(false, selectedIds, totalValue, ms)}
      onRestart={() => {
        const nextSeed = seed + 1;
        finishedRef.current = false;
        setFinished(false);
        setSeed(nextSeed);
        setInstance(generateGoblins(nextSeed, difficulty));
        setSelectedIds([]);
      }}
      onQuit={onQuit}
    >
      {({ paused, elapsedMs }) => {
        pausedRef.current = paused;
        elapsedRef.current = elapsedMs;
        const packedItems = instance.items.filter((i) => selectedIds.includes(i.id));
        const capacityPct = Math.min(100, Math.round((totalWeight / instance.capacity) * 100));
        return (
          <div style={{ display: 'grid', gridTemplateColumns: '2.15fr 1fr', gap: 'var(--sp-5)', alignItems: 'stretch' }}>
            {/* Left: Physical Treasure Vault Map */}
            <div className="ui-card" style={{ padding: 'var(--sp-3)', display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>
                  VAULT TREASURE MAP · {instance.items.length} CHAMBERS
                </span>
                <span className="t-caption" style={{ color: 'var(--ink-soft)' }}>
                  Click a chamber on the map to loot
                </span>
              </div>

              <canvas
                ref={canvasRef}
                width={MAP_W}
                height={MAP_H}
                onClick={(e) => handleMapClick(e, paused)}
                style={{
                  width: '100%',
                  height: 'auto',
                  maxWidth: 'calc((100vh - 205px) * 960 / 580)',
                  maxHeight: 'calc(100vh - 205px)',
                  aspectRatio: '960 / 580',
                  margin: '0 auto',
                  cursor: 'pointer',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--border)',
                }}
              />
            </div>

            {/* Right: Expedition Satchel */}
            <Card>
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between', gap: 'var(--sp-4)' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-4)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="t-micro" style={{ color: 'var(--you)' }}>
                      EXPEDITION SATCHEL
                    </span>
                    <span className="t-mono" style={{ fontWeight: 700, color: capacityPct >= 90 ? 'var(--warn)' : 'var(--ink)' }}>
                      {totalWeight} / {instance.capacity} kg
                    </span>
                  </div>

                  <div
                    style={{
                      height: 16,
                      width: '100%',
                      background: 'var(--surface-sunk)',
                      borderRadius: 'var(--r-pill)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${capacityPct}%`,
                        background: capacityPct >= 95 ? 'var(--warn)' : 'var(--you)',
                        transition: 'width var(--dur-2) var(--ease-out)',
                      }}
                    />
                  </div>

                  <div
                    style={{
                      minHeight: 180,
                      maxHeight: 240,
                      overflowY: 'auto',
                      background: 'var(--surface-alt)',
                      border: '1px dashed var(--border-strong)',
                      borderRadius: 'var(--r-md)',
                      padding: 'var(--sp-3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-2)',
                    }}
                  >
                    {packedItems.length === 0 ? (
                      <span className="t-caption" style={{ color: 'var(--ink-muted)', margin: 'auto' }}>
                        Satchel is empty. Click chambers on the map!
                      </span>
                    ) : (
                      packedItems.map((item) => (
                        <div
                          key={item.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: 'var(--surface)',
                            padding: '6px 12px',
                            borderRadius: 'var(--r-sm)',
                            border: '1px solid var(--border)',
                          }}
                        >
                          <span className="t-caption" style={{ color: 'var(--ink)' }}>
                            {item.name} ({item.weight} kg)
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
                            <span className="t-mono" style={{ fontSize: 13, color: 'var(--algo-strong)', fontWeight: 700 }}>
                              +{item.value}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleItem(item.id, item.weight, paused)}
                              aria-label={`Remove ${item.name}`}
                              style={{
                                border: 'none',
                                background: 'transparent',
                                color: 'var(--danger)',
                                cursor: 'pointer',
                                fontWeight: 700,
                              }}
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <span className="t-micro" style={{ color: 'var(--ink-muted)' }}>TOTAL LOOT VALUE</span>
                    <span className="t-mono-lg" style={{ color: 'var(--you-strong)' }}>{totalValue}</span>
                  </div>
                  <Button
                    variant="primary"
                    disabled={selectedIds.length === 0}
                    onClick={() => void finishGame(true, selectedIds, totalValue, elapsedMs)}
                  >
                    SUBMIT SATCHEL →
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        );
      }}
    </GameShell>
  );
}
