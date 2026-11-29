import type { Difficulty } from '@/games/types';

export const BASE_SCORES: Record<Difficulty, number> = {
  easy: 1000,
  medium: 1500,
  hard: 2000,
};

export const MAX_TIME_BONUS: Record<Difficulty, number> = {
  easy: 300,
  medium: 250,
  hard: 200,
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Deterministic scoring formula from 03-games-and-algorithms.md §0.2.
 * Unsolved runs always score 0. Never returns negative.
 */
export function computeScore(params: {
  solved: boolean;
  difficulty: Difficulty;
  efficiencyFactor: number;
  elapsedMs: number;
  timeLimitMs: number;
}): number {
  if (!params.solved) return 0;

  const base = BASE_SCORES[params.difficulty];
  const maxBonus = MAX_TIME_BONUS[params.difficulty];
  const eff = clamp(params.efficiencyFactor, 0, 1);
  const timeRatio = params.timeLimitMs > 0 ? clamp(1 - params.elapsedMs / params.timeLimitMs, 0, 1) : 0;
  const timeBonus = Math.round(maxBonus * timeRatio);

  return Math.max(0, Math.round(base * eff + timeBonus));
}
