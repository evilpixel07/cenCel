import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { createRng, randomInt } from '@/games/shared/rng';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface CityNode {
  id: number;
  label: string;
  district: string;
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

const DISTRICTS = [
  'CENTRAL HUB',
  'OLD TOWN',
  'NORTH DOCK',
  'TECH PARK',
  'MARKET SQ',
  'IRON MILL',
  'RIVERGATE',
];

export function generateCourier(seed: number, difficulty: Difficulty): CourierInstance {
  const n = CITY_COUNTS[difficulty];
  const rng = createRng(seed);

  // Cities must not all sit on a convex ring, or the TSP answer is always just
  // the outer polygon (hull order). Scatter them across the map with a minimum
  // separation and reject layouts where every city is a hull vertex.
  const MIN_SEP = 120;
  const MIN_X = 128;
  const MAX_X = 952;
  const MIN_Y = 112;
  const MAX_Y = 478;

  let coords: Array<{ x: number; y: number }> = [];

  for (let attempt = 0; attempt < 250; attempt++) {
    const next: Array<{ x: number; y: number }> = [
      // HUB anchors the upper-central map so the loop reads clearly.
      { x: randomInt(rng, 430, 651), y: randomInt(rng, MIN_Y, 197) },
    ];

    let placedAll = true;
    for (let i = 1; i < n; i++) {
      let placed = false;
      for (let tries = 0; tries < 600; tries++) {
        const x = randomInt(rng, MIN_X, MAX_X + 1);
        const y = randomInt(rng, MIN_Y, MAX_Y + 1);
        if (next.every((p) => Math.hypot(p.x - x, p.y - y) >= MIN_SEP)) {
          next.push({ x, y });
          placed = true;
          break;
        }
      }
      if (!placed) {
        placedAll = false;
        break;
      }
    }

    if (!placedAll) continue;
    coords = next;
    if (convexHullSize(next) < n) break; // force at least one interior city
  }

  // Unreachable in practice; keeps generation total if rejection ever fails.
  if (coords.length !== n) {
    coords = Array.from({ length: n }, (_, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      return { x: 540 + Math.cos(angle) * 330, y: 300 + Math.sin(angle) * 175 };
    });
  }

  const cities: CityNode[] = coords.map((p, i) => ({
    id: i,
    label: i === 0 ? 'HUB' : String.fromCharCode(64 + i),
    district: DISTRICTS[i % DISTRICTS.length],
    x: p.x,
    y: p.y,
  }));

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

/** Number of vertices in the strict convex hull (collinear edge points removed). */
function convexHullSize(points: Array<{ x: number; y: number }>): number {
  if (points.length <= 2) return points.length;
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (
    o: { x: number; y: number },
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Array<{ x: number; y: number }> = [];
  for (const p of pts) {
    while (
      lower.length >= 2 &&
      cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0
    ) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: Array<{ x: number; y: number }> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (
      upper.length >= 2 &&
      cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0
    ) {
      upper.pop();
    }
    upper.push(p);
  }

  lower.pop();
  upper.pop();
  return lower.length + upper.length;
}

export function tourLength(dist: number[][], order: number[]): number {
  let total = 0;
  for (let i = 0; i < order.length - 1; i++) {
    total += dist[order[i]][order[i + 1]];
  }
  total += dist[order[order.length - 1]][order[0]];
  return total;
}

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
        dist: instance.dist,
        playerTour,
        algoTour: solved.tour.slice(0, 3),
      },
    },
    {
      step: 2,
      caption: `Evaluated ${solved.subsetCount} city subsets via bitmask DP.`,
      visual: {
        cities: instance.cities,
        dist: instance.dist,
        playerTour,
        algoTour: solved.tour.slice(0, Math.max(3, Math.ceil(solved.tour.length * 0.7))),
      },
    },
    {
      step: 3,
      caption: `This loop is the shortest of all: ${solved.optimalDistance} km.`,
      visual: {
        cities: instance.cities,
        dist: instance.dist,
        playerTour,
        algoTour: solved.tour,
      },
    },
  ];

  return {
    algorithm: 'Bitmask DP',
    complexity: 'O(2ⁿ·n²)',
    frames,
    optimal: { primary: solved.optimalDistance, label: 'km' },
    player: { primary: playerDist, label: 'km', timeMs: playerTimeMs },
    captionLine: 'The machine remembers the best route to every subset, so it never redoes work.',
  };
}

export function drawCompassRose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  palette: ThemePalette,
): void {
  ctx.save();
  ctx.strokeStyle = palette.ink;
  ctx.fillStyle = palette.surface;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // North arrow
  ctx.fillStyle = palette.brand;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r + 4);
  ctx.lineTo(cx - 5, cy);
  ctx.lineTo(cx + 5, cy);
  ctx.closePath();
  ctx.fill();

  // South arrow
  ctx.fillStyle = palette.borderStrong;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r - 4);
  ctx.lineTo(cx - 5, cy);
  ctx.lineTo(cx + 5, cy);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = palette.ink;
  ctx.font = '700 10px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('N', cx, cy - r - 3);
  ctx.restore();
}

function drawLegWithLabel(
  ctx: CanvasRenderingContext2D,
  a: CityNode,
  b: CityNode,
  distVal: number | undefined,
  color: string,
  palette: ThemePalette,
  dashed: boolean,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  if (dashed) ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();

  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const ax = a.x + (b.x - a.x) * 0.62;
  const ay = a.y + (b.y - a.y) * 0.62;
  ctx.setLineDash([]);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(ax - 10 * Math.cos(angle - 0.4), ay - 10 * Math.sin(angle - 0.4));
  ctx.lineTo(ax - 10 * Math.cos(angle + 0.4), ay - 10 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();

  if (distVal !== undefined && !dashed) {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    ctx.fillStyle = palette.surface;
    ctx.beginPath();
    ctx.roundRect(mx - 27, my - 15, 54, 30, 999);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = palette.ink;
    ctx.font = '700 14px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${distVal}k`, mx, my + 1);
  }
  ctx.restore();
}

export function renderCourierMap(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cities: CityNode[],
  playerTour: number[],
  algoTour: number[] = [],
  distMatrix?: number[][],
  palette: ThemePalette = readThemePalette(),
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surfaceAlt;
  ctx.fillRect(0, 0, w, h);

  // Parkland green zones (physical atlas style)
  ctx.save();
  ctx.fillStyle = palette.youFill;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.ellipse(150, 120, 95, 55, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(650, 385, 105, 60, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Topographic elevation contour rings
  ctx.strokeStyle = palette.borderStrong;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  for (const r of [35, 60, 85]) {
    ctx.beginPath();
    ctx.ellipse(150, 120, r * 1.1, r * 0.65, -0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(650, 385, r * 1.2, r * 0.7, 0.3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Winding river with bridge crossings
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = palette.youFill;
  ctx.lineWidth = 28;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20, h * 0.8);
  ctx.bezierCurveTo(w * 0.3, h * 0.6, w * 0.65, h * 0.9, w + 20, h * 0.42);
  ctx.stroke();

  // Map grid coordinates & paper fold creases
  ctx.globalAlpha = 0.25;
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1;
  for (let gx = 160; gx < w; gx += 160) {
    ctx.beginPath();
    ctx.moveTo(gx, 24);
    ctx.lineTo(gx, h - 24);
    ctx.stroke();
  }
  for (let gy = 125; gy < h; gy += 125) {
    ctx.beginPath();
    ctx.moveTo(24, gy);
    ctx.lineTo(w - 24, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Highway corridors connecting cities with darker, clearer traversal weights
  ctx.save();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 5]);
  for (let i = 0; i < cities.length; i++) {
    for (let j = i + 1; j < cities.length; j++) {
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.moveTo(cities[i].x, cities[i].y);
      ctx.lineTo(cities[j].x, cities[j].y);
      ctx.stroke();

      if (distMatrix?.[i]?.[j] !== undefined) {
        const t = 0.36 + ((i + j) % 3) * 0.12;
        const lx = cities[i].x + (cities[j].x - cities[i].x) * t;
        const ly = cities[i].y + (cities[j].y - cities[i].y) * t;
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.surface;
        ctx.beginPath();
        ctx.roundRect(lx - 24, ly - 14, 48, 28, 999);
        ctx.fill();
        ctx.strokeStyle = palette.borderStrong;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([]);
        ctx.stroke();
        ctx.fillStyle = palette.ink;
        ctx.font = '700 13px Inter, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${distMatrix[i][j]}k`, lx, ly + 1);
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 2.5;
      }
    }
  }
  ctx.restore();

  // Cartographic border + grid letters
  ctx.save();
  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.fillStyle = palette.ink;
  ctx.font = '700 10px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ['A', 'B', 'C', 'D', 'E'].forEach((ch, idx) => {
    ctx.fillText(ch, 80 + idx * 160, 13);
  });
  ['1', '2', '3', '4'].forEach((num, idx) => {
    ctx.fillText(num, 10, 80 + idx * 120);
  });
  ctx.restore();

  // Player tour legs
  for (let i = 0; i < playerTour.length - 1; i++) {
    const u = playerTour[i];
    const v = playerTour[i + 1];
    drawLegWithLabel(ctx, cities[u], cities[v], distMatrix?.[u]?.[v], palette.you, palette, false);
  }
  if (playerTour.length === cities.length && cities.length > 1) {
    const u = playerTour[playerTour.length - 1];
    const v = playerTour[0];
    drawLegWithLabel(ctx, cities[u], cities[v], distMatrix?.[u]?.[v], palette.you, palette, false);
  }

  // Algorithm tour (dashed gold)
  for (let i = 0; i < algoTour.length - 1; i++) {
    const u = algoTour[i];
    const v = algoTour[i + 1];
    drawLegWithLabel(ctx, cities[u], cities[v], undefined, palette.algo, palette, true);
  }
  if (algoTour.length === cities.length && cities.length > 1) {
    const u = algoTour[algoTour.length - 1];
    const v = algoTour[0];
    drawLegWithLabel(ctx, cities[u], cities[v], undefined, palette.algo, palette, true);
  }

  // City physical pushpin markers + district labels
  for (const city of cities) {
    const visited = playerTour.includes(city.id);
    const isHub = city.id === 0;
    const radius = isHub ? 34 : 26;

    // Pin head (flat editorial pin)
    ctx.fillStyle = isHub ? palette.brand : visited ? palette.you : palette.surface;
    ctx.beginPath();
    ctx.arc(city.x, city.y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isHub ? palette.brand : visited ? palette.you : palette.ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = isHub || visited ? palette.surface : palette.ink;
    ctx.font = isHub ? '700 17px Inter, -apple-system, sans-serif' : '700 15px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(city.label, city.x, city.y + 1);

    // District nameplate pill
    const plateY = isHub ? city.y - radius - 30 : city.y + radius + 6;
    ctx.fillStyle = palette.surface;
    ctx.beginPath();
    ctx.roundRect(city.x - 62, plateY, 124, 26, 999);
    ctx.fill();
    ctx.strokeStyle = palette.borderStrong;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = palette.ink;
    ctx.font = '700 12px Inter, -apple-system, sans-serif';
    ctx.fillText(city.district ?? '', city.x, plateY + 13);
  }

  // Compass rose (top-right) & scale bar (bottom-left)
  drawCompassRose(ctx, w - 58, 62, 20, palette);

  ctx.save();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, h - 32);
  ctx.lineTo(116, h - 32);
  ctx.moveTo(36, h - 37);
  ctx.lineTo(36, h - 27);
  ctx.moveTo(76, h - 37);
  ctx.lineTo(76, h - 27);
  ctx.moveTo(116, h - 37);
  ctx.lineTo(116, h - 27);
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.font = '600 10px Inter, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('0     5     10 km', 34, h - 41);
  ctx.restore();
}
