import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface QueenPos {
  row: number;
  col: number;
}

export interface QueensInstance {
  seed: number;
  difficulty: Difficulty;
  n: number;
  requireAllQuadrants: boolean;
}

const QUEENS_SIZE: Record<Difficulty, number> = {
  easy: 5,
  medium: 6,
  hard: 8,
};

export function generateQueens(seed: number, difficulty: Difficulty): QueensInstance {
  return {
    seed,
    difficulty,
    n: QUEENS_SIZE[difficulty],
    requireAllQuadrants: difficulty === 'hard',
  };
}

export function findConflicts(queens: QueenPos[]): Array<[QueenPos, QueenPos]> {
  const pairs: Array<[QueenPos, QueenPos]> = [];
  for (let i = 0; i < queens.length; i++) {
    for (let j = i + 1; j < queens.length; j++) {
      const a = queens[i];
      const b = queens[j];
      if (
        a.row === b.row ||
        a.col === b.col ||
        Math.abs(a.row - b.row) === Math.abs(a.col - b.col)
      ) {
        pairs.push([a, b]);
      }
    }
  }
  return pairs;
}

export function hasAllFourQuadrants(queens: QueenPos[], n: number): boolean {
  const half = n / 2;
  const seen = [false, false, false, false];
  for (const q of queens) {
    const qIdx = (q.row >= half ? 2 : 0) + (q.col >= half ? 1 : 0);
    seen[qIdx] = true;
  }
  return seen.every(Boolean);
}

export function isQueensSolved(instance: QueensInstance, queens: QueenPos[]): boolean {
  if (queens.length !== instance.n) return false;
  if (findConflicts(queens).length > 0) return false;
  if (instance.requireAllQuadrants && !hasAllFourQuadrants(queens, instance.n)) {
    return false;
  }
  return true;
}

export function solveQueensBacktrack(instance: QueensInstance): {
  solution: QueenPos[];
  steps: Array<{ queens: QueenPos[]; conflict?: QueenPos; caption: string }>;
  attempts: number;
} {
  const { n, requireAllQuadrants } = instance;
  const cols = new Int32Array(n).fill(-1);
  const steps: Array<{ queens: QueenPos[]; conflict?: QueenPos; caption: string }> = [];
  let attempts = 0;

  const toList = (limitCol: number): QueenPos[] => {
    const out: QueenPos[] = [];
    for (let c = 0; c <= limitCol; c++) {
      if (cols[c] >= 0) out.push({ row: cols[c], col: c });
    }
    return out;
  };

  const isSafe = (row: number, col: number): boolean => {
    for (let c = 0; c < col; c++) {
      const r = cols[c];
      if (r === row || Math.abs(r - row) === Math.abs(c - col)) {
        return false;
      }
    }
    return true;
  };

  function backtrack(col: number): boolean {
    if (col === n) {
      const list = toList(n - 1);
      if (requireAllQuadrants && !hasAllFourQuadrants(list, n)) {
        return false;
      }
      steps.push({ queens: list, caption: 'Safe arrangement found.' });
      return true;
    }

    for (let row = 0; row < n; row++) {
      attempts++;
      if (isSafe(row, col)) {
        cols[col] = row;
        if (steps.length < 45) {
          steps.push({
            queens: toList(col),
            caption: `Placing queen at column ${col + 1}, row ${row + 1}.`,
          });
        }
        if (backtrack(col + 1)) return true;
        cols[col] = -1;
        if (steps.length < 52) {
          steps.push({
            queens: toList(col - 1),
            conflict: { row, col },
            caption: `Column ${col + 1} dead end. Retreating to column ${col}.`,
          });
        }
      } else if (steps.length < 30 && row % 2 === 0) {
        steps.push({
          queens: toList(col - 1),
          conflict: { row, col },
          caption: 'Placing a queen… conflict! Stepping back.',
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
  };
}

export function buildQueensRevealTrace(
  instance: QueensInstance,
  playerQueens: QueenPos[],
  playerPlacements: number,
  playerTimeMs: number,
): RevealTrace {
  const solved = solveQueensBacktrack(instance);
  const frames: TraceFrame[] = solved.steps.slice(0, 60).map((s, idx) => ({
    step: idx + 1,
    caption: s.caption,
    visual: {
      n: instance.n,
      algoQueens: s.queens,
      conflict: s.conflict ?? null,
      playerQueens,
    },
  }));

  return {
    algorithm: 'Backtracking',
    complexity: 'O(N!)',
    frames,
    optimal: { primary: instance.n, label: 'queens' },
    player: {
      primary: playerPlacements,
      label: 'placements',
      timeMs: playerTimeMs,
    },
    captionLine: 'Backtracking is failing on purpose, early, so you never waste a full attempt.',
  };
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
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, h);

  const size = Math.floor(Math.min(w - 48, h - 48) / n);
  const ox = Math.floor((w - size * n) / 2);
  const oy = Math.floor((h - size * n) / 2);

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? palette.surface : palette.surfaceAlt;
      ctx.fillRect(ox + c * size, oy + r * size, size, size);
    }
  }

  ctx.strokeStyle = palette.borderStrong;
  ctx.lineWidth = 2;
  ctx.strokeRect(ox, oy, size * n, size * n);

  // Threat lines in magenta
  ctx.strokeStyle = palette.brand;
  ctx.lineWidth = 3;
  for (const [a, b] of conflicts) {
    ctx.beginPath();
    ctx.moveTo(ox + (a.col + 0.5) * size, oy + (a.row + 0.5) * size);
    ctx.lineTo(ox + (b.col + 0.5) * size, oy + (b.row + 0.5) * size);
    ctx.stroke();
  }

  // Player queens (cyan)
  for (const q of queens) {
    const cx = ox + (q.col + 0.5) * size;
    const cy = oy + (q.row + 0.5) * size;
    ctx.fillStyle = palette.you;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette.surface;
    ctx.font = `700 ${Math.floor(size * 0.34)}px Inter, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Q', cx, cy + 1);
  }

  // Algorithm queens (purple) if reveal
  if (algoQueens) {
    for (const q of algoQueens) {
      const cx = ox + (q.col + 0.5) * size;
      const cy = oy + (q.row + 0.5) * size;
      ctx.fillStyle = palette.algo;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette.surface;
      ctx.font = `700 ${Math.floor(size * 0.36)}px Inter, -apple-system, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('♛', cx, cy + 1);
    }
  }

  // Conflict retreat highlight (magenta)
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
