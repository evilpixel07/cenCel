import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { createRng, shuffleInPlace } from '@/games/shared/rng';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface QueenPos {
  row: number;
  col: number;
}

export interface QueensInstance {
  seed: number;
  difficulty: Difficulty;
  n: number;
  regions: number[];
}

const QUEENS_SIZE: Record<Difficulty, number> = {
  easy: 5,
  medium: 6,
  hard: 8,
};

const REGION_FALLBACKS = [
  'rgb(253, 232, 232)',
  'rgb(230, 239, 253)',
  'rgb(228, 245, 234)',
  'rgb(254, 243, 214)',
  'rgb(242, 232, 250)',
  'rgb(229, 245, 245)',
  'rgb(251, 234, 216)',
  'rgb(237, 237, 245)',
];

function readRegionColors(): string[] {
  if (typeof document === 'undefined') return REGION_FALLBACKS;
  const styles = getComputedStyle(document.documentElement);
  return REGION_FALLBACKS.map((fb, idx) => styles.getPropertyValue(`--region-${idx}`).trim() || fb);
}

function generateSeededBasePlacement(n: number, rng: () => number): QueenPos[] {
  const cols = new Int32Array(n).fill(-1);
  const usedRow = new Uint8Array(n);

  function place(col: number): boolean {
    if (col === n) return true;
    const rows = shuffleInPlace(
      Array.from({ length: n }, (_, r) => r),
      rng,
    );
    for (const row of rows) {
      if (usedRow[row]) continue;
      if (col > 0 && Math.abs(cols[col - 1] - row) <= 1) continue;
      cols[col] = row;
      usedRow[row] = 1;
      if (place(col + 1)) return true;
      cols[col] = -1;
      usedRow[row] = 0;
    }
    return false;
  }

  place(0);
  return Array.from({ length: n }, (_, col) => ({ row: cols[col], col }));
}

function buildContiguousRegions(n: number, seeds: QueenPos[], rng: () => number): number[] {
  const total = n * n;
  const regions = new Array<number>(total).fill(-1);
  const sizes = new Array<number>(n).fill(1);
  const frontiers: number[][] = Array.from({ length: n }, () => []);
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  const pushNeighbors = (regionId: number, idx: number) => {
    const r = Math.floor(idx / n);
    const c = idx % n;
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      const nIdx = nr * n + nc;
      if (regions[nIdx] === -1) {
        frontiers[regionId].push(nIdx);
      }
    }
  };

  seeds.forEach((q, regionId) => {
    const idx = q.row * n + q.col;
    regions[idx] = regionId;
    pushNeighbors(regionId, idx);
  });

  let remaining = total - n;
  while (remaining > 0) {
    // Clean claimed cells from frontiers and find smallest active region size
    let minSize = Infinity;
    const activeRegions: number[] = [];

    for (let id = 0; id < n; id++) {
      frontiers[id] = frontiers[id].filter((cellIdx) => regions[cellIdx] === -1);
      if (frontiers[id].length > 0) {
        activeRegions.push(id);
        if (sizes[id] < minSize) {
          minSize = sizes[id];
        }
      }
    }

    if (activeRegions.length === 0) break;

    const smallest = activeRegions.filter((id) => sizes[id] <= minSize + 1);
    const chosenRegion = smallest[Math.floor(rng() * smallest.length)];
    const pool = frontiers[chosenRegion];
    const pickPos = Math.floor(rng() * pool.length);
    const cellIdx = pool[pickPos];
    pool[pickPos] = pool[pool.length - 1];
    pool.pop();

    if (regions[cellIdx] === -1) {
      regions[cellIdx] = chosenRegion;
      sizes[chosenRegion] += 1;
      remaining -= 1;
      pushNeighbors(chosenRegion, cellIdx);
    }
  }

  return regions;
}

export function generateQueens(seed: number, difficulty: Difficulty): QueensInstance {
  const n = QUEENS_SIZE[difficulty];
  const rng = createRng(seed * 7919 + n * 131);
  const baseSolution = generateSeededBasePlacement(n, rng);
  const regions = buildContiguousRegions(n, baseSolution, rng);
  return {
    seed,
    difficulty,
    n,
    regions,
  };
}

export function findConflicts(
  queens: QueenPos[],
  regions?: number[],
  n?: number,
): Array<[QueenPos, QueenPos]> {
  const pairs: Array<[QueenPos, QueenPos]> = [];
  for (let i = 0; i < queens.length; i++) {
    for (let j = i + 1; j < queens.length; j++) {
      const a = queens[i];
      const b = queens[j];
      const sameRow = a.row === b.row;
      const sameCol = a.col === b.col;
      const touchingDiag = Math.abs(a.row - b.row) <= 1 && Math.abs(a.col - b.col) <= 1;
      const sameRegion =
        Boolean(regions && n) &&
        regions![a.row * n! + a.col] === regions![b.row * n! + b.col];

      if (sameRow || sameCol || touchingDiag || sameRegion) {
        pairs.push([a, b]);
      }
    }
  }
  return pairs;
}

export function isQueensSolved(instance: QueensInstance, queens: QueenPos[]): boolean {
  if (queens.length !== instance.n) return false;
  return findConflicts(queens, instance.regions, instance.n).length === 0;
}

export function solveQueensBacktrack(instance: QueensInstance): {
  solution: QueenPos[];
  steps: Array<{ queens: QueenPos[]; conflict?: QueenPos; caption: string }>;
  attempts: number;
  placements: number;
} {
  const { n, regions } = instance;
  const cols = new Int32Array(n).fill(-1);
  const usedRow = new Uint8Array(n);
  const usedRegion = new Uint8Array(n);
  const steps: Array<{ queens: QueenPos[]; conflict?: QueenPos; caption: string }> = [];
  let attempts = 0;
  let placements = 0;

  const toList = (limitCol: number): QueenPos[] => {
    const out: QueenPos[] = [];
    for (let c = 0; c <= limitCol; c++) {
      if (cols[c] >= 0) out.push({ row: cols[c], col: c });
    }
    return out;
  };

  function backtrack(col: number): boolean {
    if (col === n) {
      steps.push({ queens: toList(n - 1), caption: 'Valid color-region arrangement found.' });
      return true;
    }

    for (let row = 0; row < n; row++) {
      attempts++;
      const reg = regions[row * n + col];
      const safeRow = !usedRow[row];
      const safeRegion = !usedRegion[reg];
      const safeDiag = col === 0 || Math.abs(cols[col - 1] - row) > 1;

      if (safeRow && safeRegion && safeDiag) {
        cols[col] = row;
        usedRow[row] = 1;
        usedRegion[reg] = 1;
        placements++;

        if (steps.length < 45) {
          steps.push({
            queens: toList(col),
            caption: `Placing queen at column ${col + 1}, row ${row + 1}.`,
          });
        }

        if (backtrack(col + 1)) return true;

        cols[col] = -1;
        usedRow[row] = 0;
        usedRegion[reg] = 0;

        if (steps.length < 52) {
          steps.push({
            queens: toList(col - 1),
            conflict: { row, col },
            caption: `Column ${col + 1} dead end. Backtracking to column ${col}.`,
          });
        }
      } else if (steps.length < 28 && row % 2 === 0) {
        const reason = !safeRegion
          ? 'region already has a queen'
          : !safeRow
            ? 'row conflict'
            : 'diagonal touch';
        steps.push({
          queens: toList(col - 1),
          conflict: { row, col },
          caption: `Skipping (${col + 1}, ${row + 1}): ${reason}.`,
        });
      }
    }
    return false;
  }

  backtrack(0);

  return {
    solution: toList(n - 1),
    steps,
    attempts,
    placements,
  };
}

export function buildQueensRevealTrace(
  instance: QueensInstance,
  playerQueens: QueenPos[],
  playerPlacements: number,
  playerTimeMs: number,
  solvedOverride?: ReturnType<typeof solveQueensBacktrack>,
): RevealTrace {
  const solved = solvedOverride ?? solveQueensBacktrack(instance);
  const frames: TraceFrame[] = solved.steps.slice(0, 60).map((s, idx) => ({
    step: idx + 1,
    caption: s.caption,
    visual: {
      n: instance.n,
      regions: instance.regions,
      algoQueens: s.queens,
      conflict: s.conflict ?? null,
      playerQueens,
    },
  }));

  return {
    algorithm: 'Backtracking',
    complexity: 'O(N!)',
    frames,
    optimal: { primary: solved.placements, label: 'placements' },
    player: {
      primary: playerPlacements,
      label: 'placements',
      timeMs: playerTimeMs,
    },
    captionLine:
      'Backtracking prunes row, color-region, and diagonal conflicts early before exploring dead ends.',
  };
}

function drawQueenCrown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  outline: string,
  hasConflict = false,
  conflictStroke?: string,
): void {
  const s = size * 0.34;
  ctx.save();

  if (hasConflict && conflictStroke) {
    ctx.strokeStyle = conflictStroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crown body path (flat base, flared sides, 3 sculpted peaks)
  const baseY = cy + s * 0.58;
  const bandTopY = cy + s * 0.3;
  const leftBaseX = cx - s * 0.72;
  const rightBaseX = cx + s * 0.72;
  const leftPeakX = cx - s * 0.86;
  const rightPeakX = cx + s * 0.86;
  const sidePeakY = cy - s * 0.42;
  const centerPeakY = cy - s * 0.68;
  const valleyY = cy + s * 0.02;

  ctx.beginPath();
  ctx.moveTo(leftBaseX, bandTopY);
  ctx.lineTo(leftPeakX, sidePeakY);
  ctx.lineTo(cx - s * 0.38, valleyY);
  ctx.lineTo(cx, centerPeakY);
  ctx.lineTo(cx + s * 0.38, valleyY);
  ctx.lineTo(rightPeakX, sidePeakY);
  ctx.lineTo(rightBaseX, bandTopY);
  ctx.closePath();

  ctx.lineJoin = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(2.5, size * 0.06);
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();

  // Base pedestal band
  const bandH = Math.max(4, s * 0.24);
  ctx.beginPath();
  ctx.roundRect(leftBaseX, baseY - bandH, rightBaseX - leftBaseX, bandH, bandH / 2);
  ctx.strokeStyle = outline;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();

  // Three crown tip pearls
  const pearlR = Math.max(2.5, s * 0.13);
  const tips: Array<[number, number]> = [
    [leftPeakX, sidePeakY - pearlR * 0.4],
    [cx, centerPeakY - pearlR * 0.4],
    [rightPeakX, sidePeakY - pearlR * 0.4],
  ];
  for (const [tx, ty] of tips) {
    ctx.beginPath();
    ctx.arc(tx, ty, pearlR, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = outline;
    ctx.lineWidth = Math.max(1.5, size * 0.04);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderQueensBoard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  n: number,
  queens: QueenPos[],
  conflicts: Array<[QueenPos, QueenPos]>,
  palette: ThemePalette = readThemePalette(),
  algoQueens?: QueenPos[],
  conflictCell?: QueenPos | null,
  cursor?: QueenPos | null,
  regions?: number[],
  marks?: QueenPos[],
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, h);

  const size = Math.floor(Math.min(w - 48, h - 48) / n);
  const ox = Math.floor((w - size * n) / 2);
  const oy = Math.floor((h - size * n) / 2);
  const regionColors = readRegionColors();

  // Fill cells by color region
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (regions && regions.length === n * n) {
        const reg = regions[r * n + c];
        ctx.fillStyle = regionColors[reg % regionColors.length];
      } else {
        ctx.fillStyle = (r + c) % 2 === 0 ? palette.surface : palette.surfaceAlt;
      }
      ctx.fillRect(ox + c * size, oy + r * size, size, size);
    }
  }

  // Thin inner cell grid
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < n; i++) {
    ctx.moveTo(ox + i * size, oy);
    ctx.lineTo(ox + i * size, oy + n * size);
    ctx.moveTo(ox, oy + i * size);
    ctx.lineTo(ox + n * size, oy + i * size);
  }
  ctx.stroke();

  // Bold region boundaries
  if (regions && regions.length === n * n) {
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 3;
    ctx.lineCap = 'square';
    ctx.beginPath();
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const reg = regions[r * n + c];
        const x = ox + c * size;
        const y = oy + r * size;
        if (c + 1 < n && regions[r * n + c + 1] !== reg) {
          ctx.moveTo(x + size, y);
          ctx.lineTo(x + size, y + size);
        }
        if (r + 1 < n && regions[(r + 1) * n + c] !== reg) {
          ctx.moveTo(x, y + size);
          ctx.lineTo(x + size, y + size);
        }
      }
    }
    ctx.stroke();
  }

  // Outer board border
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(ox, oy, size * n, size * n);

  // Player exclusion dots (for impossible squares)
  if (marks && marks.length > 0) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    const dotRadius = Math.max(4.5, size * 0.11);
    for (const m of marks) {
      const cx = ox + (m.col + 0.5) * size;
      const cy = oy + (m.row + 0.5) * size;
      ctx.beginPath();
      ctx.arc(cx, cy, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Threat lines in brand red
  ctx.strokeStyle = palette.brand;
  ctx.lineWidth = 3;
  for (const [a, b] of conflicts) {
    ctx.beginPath();
    ctx.moveTo(ox + (a.col + 0.5) * size, oy + (a.row + 0.5) * size);
    ctx.lineTo(ox + (b.col + 0.5) * size, oy + (b.row + 0.5) * size);
    ctx.stroke();
  }

  // Player queens (sculpted vector crown)
  for (const q of queens) {
    const cx = ox + (q.col + 0.5) * size;
    const cy = oy + (q.row + 0.5) * size;
    const inConflict = conflicts.some(
      ([a, b]) => (a.row === q.row && a.col === q.col) || (b.row === q.row && b.col === q.col),
    );
    drawQueenCrown(ctx, cx, cy, size, palette.you, palette.surface, inConflict, palette.brand);
  }

  // Algorithm queens (purple sculpted crown) if reveal
  if (algoQueens) {
    for (const q of algoQueens) {
      const cx = ox + (q.col + 0.5) * size;
      const cy = oy + (q.row + 0.5) * size;
      drawQueenCrown(ctx, cx, cy, size, palette.algo, palette.surface);
    }
  }

  // Conflict retreat highlight (brand red)
  if (conflictCell) {
    ctx.strokeStyle = palette.brand;
    ctx.lineWidth = 3;
    ctx.strokeRect(
      ox + conflictCell.col * size + 4,
      oy + conflictCell.row * size + 4,
      size - 8,
      size - 8,
    );
  }

  // Keyboard cursor highlight
  if (cursor) {
    ctx.strokeStyle = palette.you;
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(
      ox + cursor.col * size + 5,
      oy + cursor.row * size + 5,
      size - 10,
      size - 10,
    );
    ctx.setLineDash([]);
  }
}
