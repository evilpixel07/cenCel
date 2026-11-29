import type { Difficulty } from '@/games/types';

export interface CellCoord {
  x: number;
  y: number;
}

/** Bitmask for open passages from each cell */
export const DIR_N = 1;
export const DIR_E = 2;
export const DIR_S = 4;
export const DIR_W = 8;

export interface MazeInstance {
  seed: number;
  difficulty: Difficulty;
  width: number;
  height: number;
  /** Row-major array of open-passage bitmasks (DIR_N | DIR_E | DIR_S | DIR_W) */
  cells: Uint8Array;
  start: CellCoord;
  exit: CellCoord;
}

export interface MazeSolveVisual {
  width: number;
  height: number;
  cells: number[];
  start: CellCoord;
  exit: CellCoord;
  visited: CellCoord[];
  frontier: CellCoord[];
  algoPath: CellCoord[];
  playerPath: CellCoord[];
}
