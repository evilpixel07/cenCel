import type { ComponentType } from 'react';
import type { ScreenRoute } from '@/shell/Router';

export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameId = 'maze' | 'goblins' | 'tiles' | 'courier' | 'queens';

export interface GameResult {
  solved: boolean;
  score: number;
  moves: number;
  timeMs: number;
  inputs: unknown[];
}

export interface TraceFrame {
  step: number;
  caption: string;
  visual: Record<string, unknown>;
}

export interface RevealTrace {
  algorithm: string;
  complexity: string;
  frames: TraceFrame[];
  optimal: { primary: number; label: string };
  player: { primary: number; label: string; timeMs: number };
  higherIsBetter?: boolean;
  captionLine: string;
}

export interface GameHost {
  onScoreUpdate?: (score: number, moves: number) => void;
  onFinish: (result: GameResult) => void;
  getElapsedMs: () => number;
}

export interface GameMeta {
  id: GameId;
  route: ScreenRoute;
  name: string;
  story: string;
  tagline: string;
  revealTitle: string;
  algorithm: string;
  complexity: string;
  algorithmTag: string;
  baseScore: Record<Difficulty, number>;
  timeLimitMs: Record<Difficulty, number>;
  icon: ComponentType<{ size?: number }>;
  controls: { keys: string; pointer: string };
}

export interface GameModule<I = unknown, R extends GameResult = GameResult> {
  meta: GameMeta;
  generate(seed: number, d: Difficulty): I;
  mount(canvas: HTMLCanvasElement, host: GameHost): void;
  start(i: I, host: GameHost): void;
  pause(): void;
  resume(): void;
  finish(): R;
  solve(i: I, playerResult: R | null): RevealTrace;
  renderRevealFrame(ctx: CanvasRenderingContext2D, frame: TraceFrame, t: number): void;
}
