import { describe, expect, it } from 'vitest';
import {
  buildQueensRevealTrace,
  generateQueens,
  isQueensSolved,
  solveQueensBacktrack,
} from '@/games/queens/engine';
import type { Difficulty } from '@/games/types';

describe('Queens oracle & performance tests (A-006, NFR-004)', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  for (const difficulty of difficulties) {
    it(`finds a valid conflict-free solution on ${difficulty}`, () => {
      const inst = generateQueens(1, difficulty);
      const t0 = performance.now();
      const solved = solveQueensBacktrack(inst);
      const dt = performance.now() - t0;

      expect(dt).toBeLessThan(250);
      expect(isQueensSolved(inst, solved.solution)).toBe(true);

      const trace = buildQueensRevealTrace(inst, solved.solution, inst.n, 1000);
      expect(trace.frames.length).toBeGreaterThan(0);
      expect(trace.frames.length).toBeLessThanOrEqual(60);
    });
  }
});
