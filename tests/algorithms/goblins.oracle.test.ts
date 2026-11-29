import { describe, expect, it } from 'vitest';
import {
  buildGoblinsRevealTrace,
  generateGoblins,
  solveKnapsackDP,
  type GoblinsInstance,
} from '@/games/goblins/engine';
import type { Difficulty } from '@/games/types';

function bruteForceKnapsackOracle(inst: GoblinsInstance): number {
  const n = inst.items.length;
  let best = 0;
  for (let mask = 0; mask < 1 << n; mask++) {
    let w = 0;
    let v = 0;
    for (let i = 0; i < n; i++) {
      if ((mask & (1 << i)) !== 0) {
        w += inst.items[i].weight;
        v += inst.items[i].value;
      }
    }
    if (w <= inst.capacity && v > best) {
      best = v;
    }
  }
  return best;
}

describe('Goblins 0/1 Knapsack oracle tests (A-003, NFR-004)', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  for (const difficulty of difficulties) {
    it(`matches brute-force oracle across 20 seeds on ${difficulty}`, () => {
      for (let seed = 1; seed <= 20; seed++) {
        const inst = generateGoblins(seed * 31, difficulty);
        const oracle = bruteForceKnapsackOracle(inst);
        const solved = solveKnapsackDP(inst);

        expect(solved.optimalValue).toBe(oracle);
        const chosenWeight = inst.items
          .filter((i) => solved.chosenIds.includes(i.id))
          .reduce((s, i) => s + i.weight, 0);
        expect(chosenWeight).toBeLessThanOrEqual(inst.capacity);
      }
    });
  }

  it('builds reveal trace under 250ms and <= 60 frames', () => {
    const inst = generateGoblins(999, 'hard');
    const t0 = performance.now();
    const trace = buildGoblinsRevealTrace(inst, [], 0, 5000);
    const dt = performance.now() - t0;

    expect(dt).toBeLessThan(250);
    expect(trace.frames.length).toBeLessThanOrEqual(60);
  });
});
