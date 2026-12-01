import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { createRng, randomInt } from '@/games/shared/rng';
import { drawCompassRose } from '@/games/courier/engine';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface LootItem {
  id: number;
  name: string;
  chamber: string;
  weight: number;
  value: number;
  x: number;
  y: number;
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

const CHAMBERS = [
  'Crown Alcove',
  'Sunken Crypt',
  'Iron Forge',
  'Armory',
  'Gem Vault',
  'Idol Shrine',
  'Chart Room',
  'Jade Hall',
  'Throne Room',
];

const MAP_SLOTS: Array<{ x: number; y: number }> = [
  { x: 175, y: 125 },
  { x: 480, y: 105 },
  { x: 785, y: 130 },
  { x: 170, y: 295 },
  { x: 480, y: 285 },
  { x: 790, y: 300 },
  { x: 195, y: 465 },
  { x: 490, y: 470 },
  { x: 785, y: 455 },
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
    const slot = MAP_SLOTS[i % MAP_SLOTS.length];
    items.push({
      id: i + 1,
      name: ITEM_NAMES[i % ITEM_NAMES.length],
      chamber: CHAMBERS[i % CHAMBERS.length],
      weight,
      value,
      x: slot.x + randomInt(rng, -18, 18),
      y: slot.y + randomInt(rng, -12, 12),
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
    ctx.font = '600 18px Inter, -apple-system, sans-serif';
    ctx.fillText(b.label, 60, y);

    ctx.fillStyle = palette.surfaceAlt;
    ctx.fillRect(60, y + 14, barW, 34);

    ctx.fillStyle = b.color;
    ctx.fillRect(60, y + 14, Math.round((b.val / maxVal) * barW), 34);
  });

  if (visual.dpRow) {
    ctx.fillStyle = palette.ink;
    ctx.font = '600 14px Inter, -apple-system, sans-serif';
    ctx.fillText(`DP Row sample: [${visual.dpRow.slice(0, 12).join(', ')}…]`, 60, h - 32);
  }
}

export function renderGoblinTreasureMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  items: LootItem[],
  selectedIds: number[],
  palette: ThemePalette = readThemePalette(),
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surfaceAlt;
  ctx.fillRect(0, 0, w, h);

  // Subtle parchment map grid & fold creases
  ctx.save();
  ctx.strokeStyle = palette.borderStrong;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;
  for (let x = 80; x < w; x += 80) {
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, h - 18);
    ctx.stroke();
  }
  for (let y = 80; y < h; y += 80) {
    ctx.beginPath();
    ctx.moveTo(18, y);
    ctx.lineTo(w - 18, y);
    ctx.stroke();
  }
  ctx.restore();

  // Map border
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, w - 32, h - 32);

  // Dotted dungeon corridors connecting adjacent chambers with darker lines & larger weight tags
  ctx.save();
  for (let i = 0; i < items.length - 1; i++) {
    const a = items[i];
    const b = items[i + 1];
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.globalAlpha = 1;
    ctx.setLineDash([]);
    ctx.fillStyle = palette.surface;
    ctx.fillRect(mx - 30, my - 14, 60, 28);
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 1.75;
    ctx.strokeRect(mx - 30, my - 14, 60, 28);
    ctx.fillStyle = palette.ink;
    ctx.font = '700 14px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${b.weight} kg`, mx, my + 1);
  }
  ctx.restore();

  // Blue expedition trail linking packed treasures
  const packed = items.filter((it) => selectedIds.includes(it.id));
  if (packed.length > 1) {
    ctx.save();
    ctx.strokeStyle = palette.you;
    ctx.lineWidth = 4.5;
    for (let i = 0; i < packed.length - 1; i++) {
      const a = packed[i];
      const b = packed[i + 1];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      ctx.fillStyle = palette.youFill;
      ctx.fillRect(mx - 32, my - 15, 64, 30);
      ctx.strokeStyle = palette.you;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(mx - 32, my - 15, 64, 30);
      ctx.fillStyle = palette.ink;
      ctx.font = '700 14px Inter, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${b.weight}kg`, mx, my + 1);
    }
    ctx.restore();
  }

  // Vault chambers / treasure markers (clean 16px-feel flat cards, no shadow)
  items.forEach((item, idx) => {
    const picked = selectedIds.includes(item.id);
    const boxW = 220;
    const boxH = 94;
    const bx = item.x - boxW / 2;
    const by = item.y - boxH / 2;

    // Chamber card
    ctx.fillStyle = picked ? palette.youFill : palette.surface;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 16);
    ctx.fill();
    ctx.strokeStyle = picked ? palette.you : palette.borderStrong;
    ctx.lineWidth = picked ? 3 : 1.5;
    ctx.stroke();

    // Key number badge
    ctx.fillStyle = picked ? palette.you : palette.ink;
    ctx.beginPath();
    ctx.roundRect(bx + 10, by + 10, 26, 24, 8);
    ctx.fill();
    ctx.fillStyle = palette.surface;
    ctx.font = '700 14px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(idx + 1), bx + 23, by + 22);

    // Item name
    ctx.fillStyle = palette.ink;
    ctx.font = '700 16px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(item.name, bx + 44, by + 23);

    ctx.fillStyle = palette.ink;
    ctx.font = '600 12px Inter, -apple-system, sans-serif';
    ctx.fillText(item.chamber.toUpperCase(), bx + 10, by + 51);

    // Weight & Value tags
    ctx.fillStyle = palette.ink;
    ctx.font = '700 14px Inter, -apple-system, sans-serif';
    ctx.fillText(`${item.weight} kg`, bx + 10, by + 76);

    ctx.fillStyle = palette.algo;
    ctx.textAlign = 'right';
    ctx.fillText(`+${item.value} pts`, bx + boxW - 10, by + 76);
  });

  drawCompassRose(ctx, w - 54, 56, 20, palette);
}
