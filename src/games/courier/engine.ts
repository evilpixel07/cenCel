import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { createRng, randomInt } from '@/games/shared/rng';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface CityNode {
  id: number;
  label: string;
  x: number;
  y: number;
}

export interface CourierInstance {
  seed: number;
  difficulty: Difficulty;
  cities: CityNode[];
  dist: number[][];
}

const CITY_COUNTS: Record<Difficulty, number> = {
  easy: 5,
  medium: 6,
  hard: 7,
};

export function generateCourier(seed: number, difficulty: Difficulty): CourierInstance {
  const n = CITY_COUNTS[difficulty];
  const rng = createRng(seed);
  const cities: CityNode[] = [];

  for (let i = 0; i < n; i++) {
    const angle = (i / n) * Math.PI * 2;
    const rad = 140 + randomInt(rng, -45, 55);
    const x = Math.round(400 + Math.cos(angle) * rad * 1.4 + randomInt(rng, -25, 25));
    const y = Math.round(250 + Math.sin(angle) * rad * 0.9 + randomInt(rng, -25, 25));
    cities.push({
      id: i,
      label: i === 0 ? 'HUB' : String.fromCharCode(64 + i),
      x,
      y,
    });
  }

  const dist: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const d = Math.max(
        5,
        Math.round(Math.hypot(cities[i].x - cities[j].x, cities[i].y - cities[j].y) / 8),
      );
      dist[i][j] = d;
      dist[j][i] = d;
    }
  }

  return { seed, difficulty, cities, dist };
}

export function tourLength(dist: number[][], order: number[]): number {
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += dist[order[i]][order[i + 1]];
  }
  total += dist[order[order.length - 1]][order[0]];
  return total;
}

/**
 * Exact Held-Karp Bitmask DP for TSP starting and ending at city 0.
 * Complexity: O(2^n * n^2), instant for n <= 12.
 */
export function solveCourierBitmaskDP(instance: CourierInstance): {
  optimalDistance: number;
  tour: number[];
  subsetCount: number;
} {
  const n = instance.cities.length;
  const dist = instance.dist;
  const FULL = (1 << n) - 1;
  const INF = 1_000_000_000;

  const dp: number[][] = Array.from({ length: 1 << n }, () => new Array<number>(n).fill(INF));
  const parent: number[][] = Array.from({ length: 1 << n }, () => new Array<number>(n).fill(-1));

  dp[1][0] = 0;

  for (let mask = 1; mask <= FULL; mask++) {
    if ((mask & 1) === 0) continue;
    for (let u = 0; u < n; u++) {
      if ((mask & (1 << u)) === 0 || dp[mask][u] === INF) continue;
      for (let v = 0; v < n; v++) {
        if ((mask & (1 << v)) !== 0) continue;
        const nextMask = mask | (1 << v);
        const cand = dp[mask][u] + dist[u][v];
        if (cand < dp[nextMask][v]) {
          dp[nextMask][v] = cand;
          parent[nextMask][v] = u;
        }
      }
    }
  }

  let bestDist = INF;
  let lastCity = 0;
  for (let u = 1; u < n; u++) {
    const total = dp[FULL][u] + dist[u][0];
    if (total < bestDist) {
      bestDist = total;
      lastCity = u;
    }
  }

  const tour: number[] = [];
  let mask = FULL;
  let curr = lastCity;
  while (curr !== -1) {
    tour.push(curr);
    const prev = parent[mask][curr];
    mask ^= 1 << curr;
    curr = prev;
  }
  tour.reverse();

  return {
    optimalDistance: bestDist,
    tour,
    subsetCount: 1 << (n - 1),
  };
}

export function buildCourierRevealTrace(
  instance: CourierInstance,
  playerTour: number[],
  playerDist: number,
  playerTimeMs: number,
): RevealTrace {
  const solved = solveCourierBitmaskDP(instance);
  const frames: TraceFrame[] = [
    {
      step: 1,
      caption: 'Testing thousands of routes in a blink…',
      visual: {
        cities: instance.cities,
        playerTour,
        algoTour: solved.tour.slice(0, 3),
        final: false,
      },
    },
    {
      step: 2,
      caption: `Evaluated ${solved.subsetCount} city subsets via bitmask DP.`,
      visual: {
        cities: instance.cities,
        playerTour,
        algoTour: solved.tour.slice(0, Math.max(3, Math.ceil(solved.tour.length * 0.7))),
        final: false,
      },
    },
    {
      step: 3,
      caption: `This loop is the shortest of all: ${solved.optimalDistance} units.`,
      visual: {
        cities: instance.cities,
        playerTour,
        algoTour: solved.tour,
        final: true,
      },
    },
  ];

  return {
    algorithm: 'Bitmask DP',
    complexity: 'O(2ⁿ·n²)',
    frames,
    optimal: { primary: solved.optimalDistance, label: 'distance' },
    player: { primary: playerDist, label: 'distance', timeMs: playerTimeMs },
    captionLine: 'The machine remembers the best route to every subset, so it never redoes work.',
  };
}

export function renderCourierMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cities: CityNode[],
  playerTour: number[],
  algoTour: number[] = [],
  palette: ThemePalette = readThemePalette(),
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, h);

  // Player tour (solid cyan)
  if (playerTour.length > 1) {
    ctx.save();
    ctx.strokeStyle = palette.you;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < playerTour.length; i++) {
      const c = cities[playerTour[i]];
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    }
    if (playerTour.length === cities.length) {
      ctx.lineTo(cities[playerTour[0]].x, cities[playerTour[0]].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Algorithm tour (dashed gold)
  if (algoTour.length > 1) {
    ctx.save();
    ctx.strokeStyle = palette.algo;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    for (let i = 0; i < algoTour.length; i++) {
      const c = cities[algoTour[i]];
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    }
    if (algoTour.length === cities.length) {
      ctx.lineTo(cities[algoTour[0]].x, cities[algoTour[0]].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // City nodes
  for (const city of cities) {
    const visited = playerTour.includes(city.id);
    ctx.fillStyle = city.id === 0 ? palette.brand : visited ? palette.you : palette.surfaceAlt;
    ctx.beginPath();
    ctx.arc(city.x, city.y, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = city.id === 0 || visited ? palette.surface : palette.ink;
    ctx.font = '700 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(city.label, city.x, city.y);
  }
}
