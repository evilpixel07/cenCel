import { describe, expect, it } from 'vitest';
import {
  buildQueensRevealTrace,
  findConflicts,
  generateQueens,
  isQueensSolved,
  solveQueensBacktrack,
} from '@/games/queens/engine';
import type { Difficulty } from '@/games/types';

describe('Color-Regions Queens oracle & performance tests (A-006, NFR-004)', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  for (const difficulty of difficulties) {
    it(`generates N regions and finds a valid conflict-free solution on ${difficulty}`, () => {
      const inst = generateQueens(1, difficulty);
      expect(inst.regions).toHaveLength(inst.n * inst.n);
      expect(new Set(inst.regions).size).toBe(inst.n);

      const t0 = performance.now();
      const solved = solveQueensBacktrack(inst);
      const dt = performance.now() - t0;

      expect(dt).toBeLessThan(250);
      expect(isQueensSolved(inst, solved.solution)).toBe(true);
      expect(solved.placements).toBeGreaterThanOrEqual(inst.n);
      expect(solved.attempts).toBeGreaterThanOrEqual(solved.placements);

      const trace = buildQueensRevealTrace(inst, solved.solution, inst.n, 1000);
      expect(trace.frames.length).toBeGreaterThan(0);
      expect(trace.frames.length).toBeLessThanOrEqual(60);
      expect(trace.optimal.primary).toBe(solved.placements);
      expect(trace.optimal.label).toBe('placements');
    });
  }

  it('produces varied color-region layouts across different seeds and rejects region conflicts', () => {
    const a = generateQueens(101, 'medium');
    const b = generateQueens(202, 'medium');
    expect(a.regions).not.toEqual(b.regions);

    // Placing two queens in the same color region is flagged as a conflict
    const firstCell = { row: 0, col: 0 };
    const targetRegion = a.regions[0];
    let secondCell = { row: 0, col: 1 };
    for (let r = 0; r < a.n; r++) {
      for (let c = 0; c < a.n; c++) {
        if ((r !== 0 || c !== 0) && a.regions[r * a.n + c] === targetRegion) {
          secondCell = { row: r, col: c };
          break;
        }
      }
    }
    expect(findConflicts([firstCell, secondCell], a.regions, a.n).length).toBeGreaterThan(0);
    expect(isQueensSolved(a, [firstCell, secondCell])).toBe(false);
  });
});
