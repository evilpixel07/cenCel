import { create } from 'zustand';

interface ConfigState {
  idleTimeoutMs: number;
  soundEnabled: boolean;
  toggleSound: () => boolean;
  setIdleTimeoutMs: (ms: number) => void;
}

export const useConfigStore = create<ConfigState>((set, get) => ({
  idleTimeoutMs: 45_000,
  soundEnabled: false,
  toggleSound: () => {
    const next = !get().soundEnabled;
    set({ soundEnabled: next });
    return next;
  },
  setIdleTimeoutMs: (idleTimeoutMs) => set({ idleTimeoutMs }),
}));
