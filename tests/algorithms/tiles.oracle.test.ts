import { describe, expect, it } from 'vitest';
import {
  buildTilesRevealTrace,
  generateTiles,
  isTilesSolved,
  solveTilesIDAStar,
} from '@/games/tiles/engine';
import type { Difficulty } from '@/games/types';

function bfs8PuzzleOracle(board: number[]): number {
  const target = '1,2,3,4,5,6,7,8,0';
  const startKey = board.join(',');
  if (startKey === target) return 0;

  const visited = new Set<string>([startKey]);
  const queue: Array<{ b: number[]; dist: number }> = [{ b: board, dist: 0 }];
  let head = 0;

  while (head < queue.length) {
    const { b, dist } = queue[head++];
    const blank = b.indexOf(0);
    const r = Math.floor(blank / 3);
    const c = blank % 3;
    const neighbors = [
      r > 0 ? blank - 3 : -1,
      r < 2 ? blank + 3 : -1,
      c > 0 ? blank - 1 : -1,
      c < 2 ? blank + 1 : -1,
    ];

    for (const n of neighbors) {
      if (n === -1) continue;
      const next = b.slice();
      next[blank] = next[n];
      next[n] = 0;
      const key = next.join(',');
      if (key === target) return dist + 1;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ b: next, dist: dist + 1 });
      }
    }
  }
  return -1;
}

describe('Tiles IDA* oracle & performance tests (A-004, A-007, NFR-004)', () => {
  it('matches BFS oracle across 15 seeds on easy (8-puzzle)', () => {
    for (let seed = 1; seed <= 15; seed++) {
      const inst = generateTiles(seed * 17, 'easy');
      const oracle = bfs8PuzzleOracle(inst.board);
      const solved = solveTilesIDAStar(inst);

      expect(oracle).toBeGreaterThan(0);
      expect(solved.optimalMoves).toBe(oracle);
      const finalBoard = solved.states[solved.states.length - 1].board;
      expect(isTilesSolved(finalBoard)).toBe(true);
    }
  });

  const tiers: Difficulty[] = ['medium', 'hard'];
  for (const d of tiers) {
    it(`solves ${d} (15-puzzle) within 250ms and <= 60 frames`, () => {
      const inst = generateTiles(42, d);
      const t0 = performance.now();
      const trace = buildTilesRevealTrace(inst, 40, 12_000);
      const dt = performance.now() - t0;

      expect(dt).toBeLessThan(250);
      expect(trace.frames.length).toBeGreaterThan(0);
      expect(trace.frames.length).toBeLessThanOrEqual(60);
    });
  }
});
