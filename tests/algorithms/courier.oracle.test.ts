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

function convexHullSize(points: Array<{ x: number; y: number }>): number {
  if (points.length <= 2) return points.length;
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const cross = (
    o: { x: number; y: number },
    a: { x: number; y: number },
    b: { x: number; y: number },
  ) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: Array<{ x: number; y: number }> = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: Array<{ x: number; y: number }> = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  return lower.length + upper.length;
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

  it('scatters at least one interior city so the answer is not just the outer hull polygon', () => {
    for (const difficulty of difficulties) {
      for (let seed = 1; seed <= 30; seed++) {
        const inst = generateCourier(seed * 97, difficulty);
        expect(convexHullSize(inst.cities)).toBeLessThan(inst.cities.length);
      }
    }
  });

  it('builds reveal trace under 250ms', () => {
    const inst = generateCourier(777, 'hard');
    const t0 = performance.now();
    const trace = buildCourierRevealTrace(inst, [0, 1, 2, 3, 4, 5, 6], 100, 8000);
    const dt = performance.now() - t0;

    expect(dt).toBeLessThan(250);
    expect(trace.frames.length).toBeLessThanOrEqual(60);
  });
});
