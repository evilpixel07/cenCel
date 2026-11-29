import { create } from 'zustand';
import type { GameMeta, GameResult, RevealTrace, TraceFrame } from '@/games/types';

export type RevealRenderer = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: TraceFrame,
) => void;

interface ActiveRunState {
  game: GameMeta | null;
  seed: number;
  result: GameResult | null;
  trace: RevealTrace | null;
  rank: number | null;
  renderReveal: RevealRenderer | null;
  setCompletedRun: (data: {
    game: GameMeta;
    seed: number;
    result: GameResult;
    trace: RevealTrace;
    rank: number | null;
    renderReveal: RevealRenderer;
  }) => void;
  clearRun: () => void;
}

export const useRunStore = create<ActiveRunState>((set) => ({
  game: null,
  seed: 0,
  result: null,
  trace: null,
  rank: null,
  renderReveal: null,
  setCompletedRun: (data) => set(data),
  clearRun: () =>
    set({
      game: null,
      seed: 0,
      result: null,
      trace: null,
      rank: null,
      renderReveal: null,
    }),
}));
