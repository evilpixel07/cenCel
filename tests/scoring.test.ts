import { describe, expect, it } from 'vitest';
import { computeScore } from '@/games/shared/scoring';

describe('Deterministic Scoring Formula', () => {
  it('returns 0 when unsolved', () => {
    expect(
      computeScore({
        solved: false,
        difficulty: 'hard',
        efficiencyFactor: 1,
        elapsedMs: 1000,
        timeLimitMs: 90_000,
      }),
    ).toBe(0);
  });

  it('awards full base + max time bonus at t=0 and efficiency=1', () => {
    expect(
      computeScore({
        solved: true,
        difficulty: 'medium',
        efficiencyFactor: 1,
        elapsedMs: 0,
        timeLimitMs: 120_000,
      }),
    ).toBe(1750);
  });

  it('scales linearly with efficiency and remaining time', () => {
    const score = computeScore({
      solved: true,
      difficulty: 'easy',
      efficiencyFactor: 0.5,
      elapsedMs: 75_000,
      timeLimitMs: 150_000,
    });
    // 1000 * 0.5 + round(300 * 0.5) = 500 + 150 = 650
    expect(score).toBe(650);
  });
});
