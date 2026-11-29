import { describe, expect, it } from 'vitest';
import {
  buildCourierRevealTrace,
  generateCourier,
  solveCourierBitmaskDP,
  tourLength,
  type CourierInstance,
} from '@/games/courier/engine';
import type { Difficulty } from '@/games/types';

function bruteForceTspOracle(inst: CourierInstance): number {
  const n = inst.cities.length;
  const rest = Array.from({ length: n - 1 }, (_, i) => i + 1);
  let best = Infinity;

  function permute(idx: number) {
    if (idx === rest.length) {
      const len = tourLength(inst.dist, [0, ...rest]);
      if (len < best) best = len;
      return;
    }
    for (let i = idx; i < rest.length; i++) {
      [rest[idx], rest[i]] = [rest[i], rest[idx]];
      permute(idx + 1);
      [rest[idx], rest[i]] = [rest[i], rest[idx]];
    }
  }

  permute(0);
  return best;
}

describe('Courier Bitmask DP TSP oracle tests (A-005, NFR-004)', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  for (const difficulty of difficulties) {
    it(`matches permutation oracle across 15 seeds on ${difficulty}`, () => {
      for (let seed = 1; seed <= 15; seed++) {
        const inst = generateCourier(seed * 53, difficulty);
        const oracle = bruteForceTspOracle(inst);
        const solved = solveCourierBitmaskDP(inst);

        expect(solved.optimalDistance).toBe(oracle);
        expect(solved.tour[0]).toBe(0);
        expect(solved.tour.length).toBe(inst.cities.length);
      }
    });
  }

  it('builds reveal trace under 250ms', () => {
    const inst = generateCourier(777, 'hard');
    const t0 = performance.now();
    const trace = buildCourierRevealTrace(inst, [0, 1, 2, 3, 4, 5, 6], 100, 8000);
    const dt = performance.now() - t0;

    expect(dt).toBeLessThan(250);
    expect(trace.frames.length).toBeLessThanOrEqual(60);
  });
});
