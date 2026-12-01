import { create } from 'zustand';

interface ConfigState {
  idleTimeoutMs: number;
  soundEnabled: boolean;
  searchQuery: string;
  toggleSound: () => boolean;
  setIdleTimeoutMs: (ms: number) => void;
  setSearchQuery: (query: string) => void;
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  idleTimeoutMs: 45_000,
  soundEnabled: false,
  searchQuery: '',
  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    return next;
  },
  setIdleTimeoutMs: (idleTimeoutMs) => set({ idleTimeoutMs }),
  setSearchQuery: (searchQuery) => set({ searchQuery }),
}));
