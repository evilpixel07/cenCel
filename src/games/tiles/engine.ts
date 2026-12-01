import type { Difficulty, RevealTrace, TraceFrame } from '@/games/types';
import { createRng, randomInt } from '@/games/shared/rng';
import { readThemePalette, type ThemePalette } from '@/games/maze/render';

export interface TilesInstance {
  seed: number;
  difficulty: Difficulty;
  size: number;
  board: number[]; // length size*size, 0 represents blank
}

const TILES_CONFIG: Record<Difficulty, { size: number; scrambleMoves: number }> = {
  easy: { size: 3, scrambleMoves: 25 },
  medium: { size: 4, scrambleMoves: 40 },
  hard: { size: 4, scrambleMoves: 60 },
};

export function isTilesSolved(board: number[]): boolean {
  for (let i = 0; i < board.length - 1; i++) {
    if (board[i] !== i + 1) return false;
  }
  return board[board.length - 1] === 0;
}

export function generateTiles(seed: number, difficulty: Difficulty): TilesInstance {
  const { size, scrambleMoves } = TILES_CONFIG[difficulty];
  const rng = createRng(seed);
  const board = Array.from({ length: size * size }, (_, i) =>
    i === size * size - 1 ? 0 : i + 1,
  );

  let blankIdx = size * size - 1;
  let prevBlank = -1;
  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
  ];

  for (let m = 0; m < scrambleMoves; m++) {
    const bx = blankIdx % size;
    const by = Math.floor(blankIdx / size);
    const candidates: number[] = [];

    for (const d of dirs) {
      const nx = bx + d.dx;
      const ny = by + d.dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size) {
        const nIdx = ny * size + nx;
        if (nIdx !== prevBlank) candidates.push(nIdx);
      }
    }

    const pick = candidates[randomInt(rng, 0, candidates.length)];
    board[blankIdx] = board[pick];
    board[pick] = 0;
    prevBlank = blankIdx;
    blankIdx = pick;
  }

  // Ensure scrambled board is not accidentally solved
  if (isTilesSolved(board)) {
    [board[size * size - 1], board[size * size - 2]] = [
      board[size * size - 2],
      board[size * size - 1],
    ];
  }

  return { seed, difficulty, size, board };
}

export function manhattanDistance(board: number[], size: number): number {
  let dist = 0;
  for (let i = 0; i < board.length; i++) {
    const val = board[i];
    if (val === 0) continue;
    const targetIdx = val - 1;
    const r = Math.floor(i / size);
    const c = i % size;
    const tr = Math.floor(targetIdx / size);
    const tc = targetIdx % size;
    dist += Math.abs(r - tr) + Math.abs(c - tc);
  }
  return dist;
}

/**
 * IDA* solver with Manhattan distance heuristic.
 * Fast, low-memory, and guaranteed optimal for 8-puzzle and 15-puzzle.
 */
export function solveTilesIDAStar(instance: TilesInstance): {
  optimalMoves: number;
  states: Array<{ board: number[]; h: number }>;
} {
  const { board, size } = instance;
  const startBoard = board.slice();
  const startBlank = startBoard.indexOf(0);
  const dirs = [-size, 1, size, -1];
  const dirCheck = (idx: number, dIdx: number): number => {
    const x = idx % size;
    const y = Math.floor(idx / size);
    if (dIdx === 0 && y > 0) return idx - size;
    if (dIdx === 1 && x < size - 1) return idx + 1;
    if (dIdx === 2 && y < size - 1) return idx + size;
    if (dIdx === 3 && x > 0) return idx - 1;
    return -1;
  };
  void dirs;

  let threshold = manhattanDistance(startBoard, size);
  const pathBoards: Array<{ board: number[]; h: number }> = [
    { board: startBoard.slice(), h: threshold },
  ];

  const FOUND = -1;

  function search(
    curr: number[],
    blank: number,
    prevBlank: number,
    g: number,
    bound: number,
  ): number {
    const h = manhattanDistance(curr, size);
    const f = g + h;
    if (f > bound) return f;
    if (h === 0) return FOUND;

    let minNext = Infinity;
    for (let d = 0; d < 4; d++) {
      const nextBlank = dirCheck(blank, d);
      if (nextBlank === -1 || nextBlank === prevBlank) continue;

      curr[blank] = curr[nextBlank];
      curr[nextBlank] = 0;
      const nextH = manhattanDistance(curr, size);
      pathBoards.push({ board: curr.slice(), h: nextH });

      const res = search(curr, nextBlank, blank, g + 1, bound);
      if (res === FOUND) return FOUND;
      if (res < minNext) minNext = res;

      pathBoards.pop();
      curr[nextBlank] = curr[blank];
      curr[blank] = 0;
    }
    return minNext;
  }

  for (let iter = 0; iter < 100; iter++) {
    const res = search(startBoard, startBlank, -1, 0, threshold);
    if (res === FOUND) {
      return {
        optimalMoves: pathBoards.length - 1,
        states: pathBoards,
      };
    }
    if (res === Infinity) break;
    threshold = res;
  }

  return { optimalMoves: pathBoards.length - 1, states: pathBoards };
}

export function buildTilesRevealTrace(
  instance: TilesInstance,
  playerMoves: number,
  playerTimeMs: number,
): RevealTrace {
  const solved = solveTilesIDAStar(instance);
  const stepCount = solved.states.length;
  const maxFrames = 55;
  const stride = Math.max(1, Math.ceil(stepCount / maxFrames));
  const frames: TraceFrame[] = [];

  for (let i = 0; i < stepCount; i += stride) {
    const st = solved.states[i];
    frames.push({
      step: frames.length + 1,
      caption:
        i === 0
          ? 'Estimating how far each tile is from home…'
          : st.h === 0
            ? `Solved in ${solved.optimalMoves} moves. You took ${playerMoves}.`
            : `Taking the move that gets closest to solved (h = ${st.h}).`,
      visual: {
        size: instance.size,
        board: st.board,
        h: st.h,
      },
    });
  }

  const last = solved.states[stepCount - 1];
  if (frames[frames.length - 1]?.visual.h !== 0) {
    frames.push({
      step: frames.length + 1,
      caption: `Solved in ${solved.optimalMoves} moves. You took ${playerMoves}.`,
      visual: {
        size: instance.size,
        board: last.board,
        h: 0,
      },
    });
  }

  return {
    algorithm: instance.difficulty === 'hard' ? 'IDA*' : 'A* Search',
    complexity: 'O(b^d) · Manhattan',
    frames: frames.slice(0, 60),
    optimal: { primary: solved.optimalMoves, label: 'moves' },
    player: { primary: playerMoves, label: 'moves', timeMs: playerTimeMs },
    captionLine: "A* doesn't try everything — it guesses how far it has left, and guesses well.",
  };
}

export function renderTilesBoard(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  size: number,
  board: number[],
  palette: ThemePalette = readThemePalette(),
  showHeuristic?: number,
): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, w, h);

  const cell = Math.floor(Math.min(w - 60, h - 60) / size);
  const ox = Math.floor((w - cell * size) / 2);
  const oy = Math.floor((h - cell * size) / 2);

  for (let i = 0; i < board.length; i++) {
    const val = board[i];
    const r = Math.floor(i / size);
    const c = i % size;
    const x = ox + c * cell;
    const y = oy + r * cell;

    if (val === 0) {
      ctx.fillStyle = palette.surfaceAlt;
      ctx.beginPath();
      ctx.roundRect(x + 4, y + 4, cell - 8, cell - 8, 14);
      ctx.fill();
      continue;
    }

    const inPlace = val === i + 1;
    ctx.fillStyle = inPlace ? palette.youFill : palette.surfaceAlt;
    ctx.beginPath();
    ctx.roundRect(x + 4, y + 4, cell - 8, cell - 8, 14);
    ctx.fill();

    ctx.strokeStyle = inPlace ? palette.you : palette.borderStrong;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = `700 ${Math.floor(cell * 0.36)}px Inter, -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(val), x + cell / 2, y + cell / 2);
  }

  if (showHeuristic !== undefined) {
    ctx.fillStyle = palette.algo;
    ctx.font = '700 16px Inter, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`h = ${showHeuristic}`, 18, 26);
  }
}
