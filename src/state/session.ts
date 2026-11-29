import { create } from 'zustand';
import type { Category } from '@/content/copy';
import type { Difficulty, GameId } from '@/games/types';

export type GameMode = 'quick' | 'gauntlet';

export const GAUNTLET_ORDER: GameId[] = ['maze', 'goblins', 'tiles', 'courier', 'queens'];

export interface GauntletRoundScore {
  gameId: GameId;
  score: number;
  solved: boolean;
}

const LS_CATEGORY_KEY = 'brainiac.lastCategory';
const LS_DIFFICULTY_KEY = 'brainiac.lastDifficulty';

function loadCategory(): Category {
  try {
    const saved = window.localStorage.getItem(LS_CATEGORY_KEY);
    if (saved === 'student' || saved === 'college' || saved === 'faculty' || saved === 'guest') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'student';
}

function loadDifficulty(): Difficulty {
  try {
    const saved = window.localStorage.getItem(LS_DIFFICULTY_KEY);
    if (saved === 'easy' || saved === 'medium' || saved === 'hard') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return 'easy';
}

interface SessionState {
  sessionId: string | null;
  nickname: string;
  category: Category;
  mode: GameMode;
  difficulty: Difficulty;
  isPaused: boolean;
  gauntletRound: number; // 1..5 when in gauntlet
  gauntletScores: GauntletRoundScore[];
  gauntletPartial: boolean;
  gauntletRank: number | null;
  setNickname: (nickname: string) => void;
  setCategory: (category: Category) => void;
  setMode: (mode: GameMode) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setSessionId: (id: string | null) => void;
  setPaused: (paused: boolean) => void;
  startGauntlet: () => void;
  recordGauntletRound: (entry: GauntletRoundScore) => void;
  advanceGauntletRound: () => void;
  setGauntletFinish: (partial: boolean, rank: number | null) => void;
  resetPlayer: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  sessionId: null,
  nickname: '',
  category: loadCategory(),
  mode: 'quick',
  difficulty: loadDifficulty(),
  isPaused: false,
  gauntletRound: 1,
  gauntletScores: [],
  gauntletPartial: false,
  gauntletRank: null,

  setNickname: (nickname) => set({ nickname }),
  setCategory: (category) => {
    try {
      window.localStorage.setItem(LS_CATEGORY_KEY, category);
    } catch {
      // ignore
    }
    set({ category });
  },
  setMode: (mode) => set({ mode }),
  setDifficulty: (difficulty) => {
    try {
      window.localStorage.setItem(LS_DIFFICULTY_KEY, difficulty);
    } catch {
      // ignore
    }
    set({ difficulty });
  },
  setSessionId: (sessionId) => set({ sessionId }),
  setPaused: (isPaused) => set({ isPaused }),
  startGauntlet: () =>
    set({
      mode: 'gauntlet',
      gauntletRound: 1,
      gauntletScores: [],
      gauntletPartial: false,
      gauntletRank: null,
    }),
  recordGauntletRound: (entry) =>
    set((s) => ({
      gauntletScores: [...s.gauntletScores, entry],
    })),
  advanceGauntletRound: () =>
    set((s) => ({
      gauntletRound: Math.min(5, s.gauntletRound + 1),
    })),
  setGauntletFinish: (gauntletPartial, gauntletRank) =>
    set({ gauntletPartial, gauntletRank }),
  resetPlayer: () =>
    set({
      sessionId: null,
      nickname: '',
      isPaused: false,
      mode: 'quick',
      gauntletRound: 1,
      gauntletScores: [],
      gauntletPartial: false,
      gauntletRank: null,
    }),
}));
