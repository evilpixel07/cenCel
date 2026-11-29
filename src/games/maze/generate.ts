import type { Difficulty } from '@/games/types';
import { createRng, randomInt, shuffleInPlace } from '@/games/shared/rng';
import {
  DIR_E,
  DIR_N,
  DIR_S,
  DIR_W,
  type CellCoord,
  type MazeInstance,
} from './types';

const MAZE_CONFIG: Record<Difficulty, { width: number; height: number; braidRatio: number }> = {
  easy: { width: 15, height: 11, braidRatio: 0.18 },
  medium: { width: 21, height: 15, braidRatio: 0.26 },
  hard: { width: 27, height: 19, braidRatio: 0.33 },
};

const DIRS = [
  { dx: 0, dy: -1, bit: DIR_N, opp: DIR_S },
  { dx: 1, dy: 0, bit: DIR_E, opp: DIR_W },
  { dx: 0, dy: 1, bit: DIR_S, opp: DIR_N },
  { dx: -1, dy: 0, bit: DIR_W, opp: DIR_E },
] as const;

function popcount(mask: number): number {
  let c = 0;
  let m = mask;
  while (m) {
    c += m & 1;
    m >>= 1;
  }
  return c;
}

function bfsFarthest(
  width: number,
  height: number,
  cells: Uint8Array,
  origin: CellCoord,
): { cell: CellCoord; dist: number } {
  const total = width * height;
  const dist = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const startIdx = origin.y * width + origin.x;
  dist[startIdx] = 0;
  queue[tail++] = startIdx;

  let bestIdx = startIdx;
  let bestDist = 0;

  while (head < tail) {
    const idx = queue[head++];
    const d = dist[idx];
    if (d > bestDist) {
      bestDist = d;
      bestIdx = idx;
    }
    const cx = idx % width;
    const cy = Math.floor(idx / width);
    const mask = cells[idx];

    for (const dir of DIRS) {
      if ((mask & dir.bit) === 0) continue;
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      const nIdx = ny * width + nx;
      if (dist[nIdx] === -1) {
        dist[nIdx] = d + 1;
        queue[tail++] = nIdx;
      }
    }
  }

  return {
    cell: { x: bestIdx % width, y: Math.floor(bestIdx / width) },
    dist: bestDist,
  };
}

export function generateMaze(seed: number, difficulty: Difficulty): MazeInstance {
  const { width, height, braidRatio } = MAZE_CONFIG[difficulty];
  const rng = createRng(seed);
  const cells = new Uint8Array(width * height);
  const visited = new Uint8Array(width * height);

  // Iterative recursive backtracker to avoid call-stack limits
  const stack: number[] = [];
  const startX = randomInt(rng, 0, width);
  const startY = randomInt(rng, 0, height);
  const startIdx = startY * width + startX;
  visited[startIdx] = 1;
  stack.push(startIdx);

  while (stack.length > 0) {
    const idx = stack[stack.length - 1];
    const cx = idx % width;
    const cy = Math.floor(idx / width);

    const neighbors: Array<{ nIdx: number; bit: number; opp: number }> = [];
    for (const dir of DIRS) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const nIdx = ny * width + nx;
        if (!visited[nIdx]) {
          neighbors.push({ nIdx, bit: dir.bit, opp: dir.opp });
        }
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const pick = neighbors[randomInt(rng, 0, neighbors.length)];
      cells[idx] |= pick.bit;
      cells[pick.nIdx] |= pick.opp;
      visited[pick.nIdx] = 1;
      stack.push(pick.nIdx);
    }
  }

  // Braid by removing a fraction of dead-ends to create loops
  const deadEnds: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    if (popcount(cells[i]) === 1) {
      deadEnds.push(i);
    }
  }
  shuffleInPlace(deadEnds, rng);
  const toBraid = Math.floor(deadEnds.length * braidRatio);

  for (let k = 0; k < toBraid; k++) {
    const idx = deadEnds[k];
    if (popcount(cells[idx]) !== 1) continue;
    const cx = idx % width;
    const cy = Math.floor(idx / width);
    const closed: Array<{ nIdx: number; bit: number; opp: number }> = [];
    for (const dir of DIRS) {
      if ((cells[idx] & dir.bit) !== 0) continue;
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        closed.push({ nIdx: ny * width + nx, bit: dir.bit, opp: dir.opp });
      }
    }
    if (closed.length > 0) {
      const pick = closed[randomInt(rng, 0, closed.length)];
      cells[idx] |= pick.bit;
      cells[pick.nIdx] |= pick.opp;
    }
  }

  // Place start and exit at maximum BFS diameter
  const pass1 = bfsFarthest(width, height, cells, { x: 0, y: 0 });
  const pass2 = bfsFarthest(width, height, cells, pass1.cell);

  return {
    seed,
    difficulty,
    width,
    height,
    cells,
    start: pass1.cell,
    exit: pass2.cell,
  };
}
