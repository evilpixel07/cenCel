import { create } from 'zustand';
import type { Category } from '@/content/copy';
import type { Difficulty } from '@/games/types';

export type GameMode = 'quick' | 'gauntlet';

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
  setNickname: (nickname: string) => void;
  setCategory: (category: Category) => void;
  setMode: (mode: GameMode) => void;
  setDifficulty: (difficulty: Difficulty) => void;
  setSessionId: (id: string | null) => void;
  setPaused: (paused: boolean) => void;
  resetPlayer: () => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  sessionId: null,
  nickname: '',
  category: loadCategory(),
  mode: 'quick',
  difficulty: loadDifficulty(),
  isPaused: false,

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
  resetPlayer: () => set({ sessionId: null, nickname: '', isPaused: false }),
}));
