import type { RevealTrace, TraceFrame } from '@/games/types';
import {
  DIR_E,
  DIR_N,
  DIR_S,
  DIR_W,
  type CellCoord,
  type MazeInstance,
} from './types';

const DIRS = [
  { dx: 0, dy: -1, bit: DIR_N },
  { dx: 1, dy: 0, bit: DIR_E },
  { dx: 0, dy: 1, bit: DIR_S },
  { dx: -1, dy: 0, bit: DIR_W },
] as const;

export interface MazeSolveResult {
  optimalSteps: number;
  path: CellCoord[];
  visitedCount: number;
  snapshots: Array<{ visited: CellCoord[]; frontier: CellCoord[] }>;
}

export function solveMazeOptimal(instance: MazeInstance): MazeSolveResult {
  const { width, height, cells, start, exit } = instance;
  const total = width * height;
  const startIdx = start.y * width + start.x;
  const exitIdx = exit.y * width + exit.x;

  const parent = new Int32Array(total).fill(-1);
  const visited = new Uint8Array(total);
  const gScore = new Int32Array(total).fill(1_000_000_000);

  const useAStar = instance.difficulty === 'hard';
  const visitedOrder: CellCoord[] = [];
  const snapshots: Array<{ visited: CellCoord[]; frontier: CellCoord[] }> = [];

  const heuristic = (idx: number) => {
    if (!useAStar) return 0;
    const x = idx % width;
    const y = Math.floor(idx / width);
    return Math.abs(x - exit.x) + Math.abs(y - exit.y);
  };

  // Priority queue (min-heap on f = g + h) for A*, FIFO for BFS
  const open: number[] = [startIdx];
  gScore[startIdx] = 0;
  visited[startIdx] = 1;

  let found = false;
  let stepCounter = 0;

  while (open.length > 0) {
    let currentIdx: number;
    if (useAStar) {
      let bestPos = 0;
      let bestF = gScore[open[0]] + heuristic(open[0]);
      for (let i = 1; i < open.length; i++) {
        const f = gScore[open[i]] + heuristic(open[i]);
        if (f < bestF) {
          bestF = f;
          bestPos = i;
        }
      }
      currentIdx = open[bestPos];
      open.splice(bestPos, 1);
    } else {
      currentIdx = open.shift()!;
    }

    const cx = currentIdx % width;
    const cy = Math.floor(currentIdx / width);
    visitedOrder.push({ x: cx, y: cy });
    stepCounter++;

    if (stepCounter % 6 === 0 || currentIdx === exitIdx) {
      snapshots.push({
        visited: visitedOrder.slice(),
        frontier: open.map((idx) => ({ x: idx % width, y: Math.floor(idx / width) })),
      });
    }

    if (currentIdx === exitIdx) {
      found = true;
      break;
    }

    const mask = cells[currentIdx];
    for (const dir of DIRS) {
      if ((mask & dir.bit) === 0) continue;
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;
      const nIdx = ny * width + nx;
      const tentativeG = gScore[currentIdx] + 1;

      if (!visited[nIdx] || tentativeG < gScore[nIdx]) {
        visited[nIdx] = 1;
        parent[nIdx] = currentIdx;
        gScore[nIdx] = tentativeG;
        if (!open.includes(nIdx)) {
          open.push(nIdx);
        }
      }
    }
  }

  const path: CellCoord[] = [];
  if (found) {
    let curr = exitIdx;
    while (curr !== -1) {
      path.push({ x: curr % width, y: Math.floor(curr / width) });
      if (curr === startIdx) break;
      curr = parent[curr];
    }
    path.reverse();
  }

  return {
    optimalSteps: Math.max(0, path.length - 1),
    path,
    visitedCount: visitedOrder.length,
    snapshots,
  };
}

/** Down-sample snapshots to <= 60 frames per 08-technical-architecture.md §6 */
function sampleSnapshots<T>(items: T[], maxCount: number): T[] {
  if (items.length <= maxCount) return items;
  const result: T[] = [];
  for (let i = 0; i < 5; i++) result.push(items[i]);
  const middleSlots = maxCount - 10;
  const span = items.length - 10;
  for (let i = 1; i <= middleSlots; i++) {
    const idx = 5 + Math.floor((i * span) / (middleSlots + 1));
    result.push(items[idx]);
  }
  for (let i = items.length - 5; i < items.length; i++) result.push(items[i]);
  return result;
}

export function buildMazeRevealTrace(
  instance: MazeInstance,
  playerPath: CellCoord[],
  playerTimeMs: number,
): RevealTrace {
  const solved = solveMazeOptimal(instance);
  const sampled = sampleSnapshots(solved.snapshots, 36);
  const cellsArr = Array.from(instance.cells);

  // Phase 1: Search wavefront expansion (BFS / A*)
  const frames: TraceFrame[] = sampled.map((snap, idx) => {
    const isFirst = idx === 0;
    const isLastWave = idx === sampled.length - 1;
    const caption = isFirst
      ? 'Scanning every road at once…'
      : isLastWave
        ? 'Exit found! Tracing the shortest route…'
        : `Node ${snap.visited.length} reached. Expanding frontier…`;

    return {
      step: idx + 1,
      caption,
      visual: {
        width: instance.width,
        height: instance.height,
        cells: cellsArr,
        start: instance.start,
        exit: instance.exit,
        visited: snap.visited,
        frontier: snap.frontier,
        algoPath: [],
        playerPath,
      },
    };
  });

  // Phase 2: Ghost Car progressively driving the optimal shortest route
  const fullVisited = solved.snapshots[solved.snapshots.length - 1]?.visited ?? [];
  const pathLen = solved.path.length;
  const driveFrames = Math.min(18, Math.max(4, pathLen));
  for (let d = 1; d <= driveFrames; d++) {
    const endIdx = Math.max(1, Math.round((d / driveFrames) * pathLen));
    const partialPath = solved.path.slice(0, endIdx);
    const isDone = endIdx >= pathLen;
    frames.push({
      step: frames.length + 1,
      caption: isDone
        ? `Shortest route: ${solved.optimalSteps} steps.`
        : `Ghost Car driving optimal leg (${endIdx}/${pathLen})…`,
      visual: {
        width: instance.width,
        height: instance.height,
        cells: cellsArr,
        start: instance.start,
        exit: instance.exit,
        visited: fullVisited,
        frontier: [],
        algoPath: partialPath,
        playerPath,
      },
    });
  }

  const isAStar = instance.difficulty === 'hard';
  return {
    algorithm: isAStar ? 'A* Search' : 'BFS',
    complexity: isAStar ? 'O(E) · Manhattan' : 'O(V + E)',
    frames: frames.slice(0, 60),
    optimal: { primary: solved.optimalSteps, label: 'steps' },
    player: {
      primary: Math.max(0, playerPath.length - 1),
      label: 'steps',
      timeMs: playerTimeMs,
    },
    captionLine: isAStar
      ? "A* follows the Manhattan heuristic straight toward the exit instead of checking blind alleys."
      : "BFS doesn't guess. It checks every road at the same time.",
  };
}
