import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { createRng, randomInt } from '@/games/shared/rng';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface LootItem {
  id: number;
  name: string;
  weight: number;
  value: number;
}

export interface GoblinsInstance {
  seed: number;
  difficulty: Difficulty;
  capacity: number;
  items: LootItem[];
}

const ITEM_NAMES = [
  'Ruby Crown',
  'Gold Chalice',
  'Emerald Dagger',
  'Silver Shield',
  'Sapphire Ring',
  'Obsidian Idol',
  'Bronze Compass',
  'Jade Amulet',
  'Diamond Brooch',
];

const GOBLIN_CONFIG: Record<Difficulty, { count: number; capacity: number }> = {
  easy: { count: 6, capacity: 15 },
  medium: { count: 8, capacity: 22 },
  hard: { count: 9, capacity: 28 },
};

export function generateGoblins(seed: number, difficulty: Difficulty): GoblinsInstance {
  const { count, capacity } = GOBLIN_CONFIG[difficulty];
  const rng = createRng(seed);
  const items: LootItem[] = [];

  for (let i = 0; i < count; i++) {
    const weight = randomInt(rng, 2, Math.max(4, Math.floor(capacity * 0.45)));
    const value = weight * randomInt(rng, 8, 22) + randomInt(rng, 5, 35);
    items.push({
      id: i + 1,
      name: ITEM_NAMES[i % ITEM_NAMES.length],
      weight,
      value,
    });
  }

  return { seed, difficulty, capacity, items };
}

export function solveKnapsackDP(instance: GoblinsInstance): {
  optimalValue: number;
  chosenIds: number[];
  greedyValue: number;
  greedyIds: number[];
  dpTable: number[][];
} {
  const { items, capacity } = instance;
  const n = items.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(capacity + 1).fill(0),
  );

  for (let i = 1; i <= n; i++) {
    const item = items[i - 1];
    for (let w = 0; w <= capacity; w++) {
      dp[i][w] = dp[i - 1][w];
      if (item.weight <= w) {
        dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - item.weight] + item.value);
      }
    }
  }

  // Backtrack chosen items
  const chosenIds: number[] = [];
  let remW = capacity;
  for (let i = n; i >= 1; i--) {
    if (dp[i][remW] !== dp[i - 1][remW]) {
      const item = items[i - 1];
      chosenIds.push(item.id);
      remW -= item.weight;
    }
  }
  chosenIds.reverse();

  // Greedy by value/weight ratio for comparison
  const sorted = [...items].sort((a, b) => b.value / b.weight - a.value / a.weight);
  let gWeight = 0;
  let greedyValue = 0;
  const greedyIds: number[] = [];
  for (const item of sorted) {
    if (gWeight + item.weight <= capacity) {
      gWeight += item.weight;
      greedyValue += item.value;
      greedyIds.push(item.id);
    }
  }

  return {
    optimalValue: dp[n][capacity],
    chosenIds,
    greedyValue,
    greedyIds,
    dpTable: dp,
  };
}

export function buildGoblinsRevealTrace(
  instance: GoblinsInstance,
  playerIds: number[],
  playerValue: number,
  playerTimeMs: number,
): RevealTrace {
  const solved = solveKnapsackDP(instance);
  const frames: TraceFrame[] = [];

  frames.push({
    step: 1,
    caption: 'The goblin grabbed the shiniest loot first…',
    visual: {
      mode: 'greedy',
      greedyValue: solved.greedyValue,
      optimalValue: solved.optimalValue,
      playerValue,
      chosenIds: solved.greedyIds,
      playerIds,
      items: instance.items,
    },
  });

  for (let row = 1; row <= instance.items.length; row++) {
    frames.push({
      step: frames.length + 1,
      caption: `Checking item ${row}/${instance.items.length} across all weights.`,
      visual: {
        mode: 'dp',
        row,
        dpRow: solved.dpTable[row],
        greedyValue: solved.greedyValue,
        optimalValue: solved.optimalValue,
        playerValue,
        chosenIds: solved.chosenIds,
        playerIds,
        items: instance.items,
      },
    });
  }

  frames.push({
    step: frames.length + 1,
    caption: `Greedy bag ${solved.greedyValue}. Best bag ${solved.optimalValue}. Yours ${playerValue}.`,
    visual: {
      mode: 'compare',
      greedyValue: solved.greedyValue,
      optimalValue: solved.optimalValue,
      playerValue,
      chosenIds: solved.chosenIds,
      playerIds,
      items: instance.items,
    },
  });

  return {
    algorithm: 'Dynamic Programming',
    complexity: 'O(nW)',
    frames: frames.slice(0, 60),
    optimal: { primary: solved.optimalValue, label: 'value' },
    player: { primary: playerValue, label: 'value', timeMs: playerTimeMs },
    higherIsBetter: true,
    captionLine: 'Greedy takes the best-looking thing now. DP checks every combination and knows.',
  };
}

export function renderGoblinsReveal(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  visual: {
    mode: 'greedy' | 'dp' | 'compare';
    greedyValue: number;
    optimalValue: number;
    playerValue: number;
    dpRow?: number[];
  },
  palette: ThemePalette = readThemePalette(),
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, h);

  const maxVal = Math.max(1, visual.optimalValue, visual.playerValue, visual.greedyValue);
  const bars = [
    { label: `YOU (${visual.playerValue})`, val: visual.playerValue, color: palette.you },
    { label: `GREEDY GOBLIN (${visual.greedyValue})`, val: visual.greedyValue, color: palette.brand },
    { label: `DP OPTIMAL (${visual.optimalValue})`, val: visual.optimalValue, color: palette.algo },
  ];

  const barW = w - 120;
  bars.forEach((b, idx) => {
    const y = 70 + idx * 105;
    ctx.fillStyle = palette.ink;
    ctx.font = '600 18px sans-serif';
    ctx.fillText(b.label, 60, y);

    ctx.fillStyle = palette.surfaceAlt;
    ctx.fillRect(60, y + 14, barW, 34);

    ctx.fillStyle = b.color;
    ctx.fillRect(60, y + 14, Math.round((b.val / maxVal) * barW), 34);
  });

  if (visual.dpRow) {
    ctx.fillStyle = palette.ink;
    ctx.font = '500 14px monospace';
    ctx.fillText(`DP Row sample: [${visual.dpRow.slice(0, 12).join(', ')}…]`, 60, h - 32);
  }
}
