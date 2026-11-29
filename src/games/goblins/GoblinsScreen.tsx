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
  renderGoblinsReveal,
  solveKnapsackDP,
} from './engine';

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
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || finishedRef.current) return;
      const num = Number(e.key);
      if (num >= 1 && num <= instance.items.length) {
        const item = instance.items[num - 1];
        toggleItem(item.id, item.weight, pausedRef.current);
      } else if (e.key === 'Enter') {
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
        return (
        <Card>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'var(--sp-3)' }}>
              {instance.items.map((item) => {
                const picked = selectedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id, item.weight, paused)}
                    style={{
                      textAlign: 'left',
                      padding: 'var(--sp-4)',
                      borderRadius: 'var(--r-md)',
                      border: `2px solid ${picked ? 'var(--you)' : 'var(--border)'}`,
                      background: picked ? 'var(--you-fill)' : 'var(--surface-alt)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 'var(--sp-1)',
                      color: 'var(--ink)',
                    }}
                  >
                    <span className="t-body-strong">{item.name}</span>
                    <span className="t-mono" style={{ fontSize: 14, color: 'var(--ink-soft)' }}>
                      Weight: {item.weight} kg · Value: {item.value}
                    </span>
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="t-body" style={{ color: 'var(--ink-soft)' }}>
                Capacity used: <strong className="t-mono">{totalWeight} / {instance.capacity} kg</strong>
              </span>
              <Button
                variant="primary"
                onClick={() => void finishGame(true, selectedIds, totalValue, elapsedMs)}
              >
                SUBMIT BAG →
              </Button>
            </div>
          </div>
        </Card>
        );
      }}
    </GameShell>
  );
}
