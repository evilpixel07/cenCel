import type { Category } from '@/content/copy';
import type { Difficulty } from '@/games/types';
import type { GameMode } from '@/state/session';

export interface CreateSessionPayload {
  nickname: string;
  category: Category;
  mode: GameMode;
  difficulty: Difficulty;
}

export interface CreateSessionResponse {
  id: string;
  startedAt: number;
}

export interface TopTodayEntry {
  nickname: string;
  category: Category;
  score: number;
  gameId: string;
}

const QUEUE_KEY = 'brainiac.offlineQueue';

function enqueueOffline(payload: unknown): void {
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    const arr: unknown[] = raw ? JSON.parse(raw) : [];
    arr.push(payload);
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage errors
  }
}

export async function createSession(
  payload: CreateSessionPayload,
): Promise<CreateSessionResponse> {
  try {
    const res = await fetch('/api/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as CreateSessionResponse;
  } catch {
    const fallback: CreateSessionResponse = {
      id: `local-${crypto.randomUUID()}`,
      startedAt: Date.now(),
    };
    enqueueOffline({ type: 'session', payload, fallback });
    return fallback;
  }
}

export async function fetchTopToday(): Promise<TopTodayEntry | null> {
  try {
    const res = await fetch('/api/sessions/top-today');
    if (!res.ok) return null;
    const data = (await res.json()) as { top: TopTodayEntry | null };
    return data.top ?? null;
  } catch {
    return null;
  }
}

export interface SubmitScorePayload {
  sessionId: string;
  gameId: string;
  difficulty: Difficulty;
  score: number;
  solved: boolean;
  moves: number;
  timeMs: number;
  optimal: number;
  gauntletRound?: number;
}

export interface BoardStats {
  playersToday: number;
  gamesPlayed: number;
}

export interface GameBoardEntry {
  rank: number;
  id: number;
  sessionId: string;
  nickname: string;
  category: Category;
  score: number;
  moves: number | null;
  timeMs: number;
  solved: number;
  createdAt: number;
}

export interface GrandBoardEntry {
  rank: number;
  id: number;
  sessionId: string;
  nickname: string;
  category: Category;
  total: number;
  difficulty: Difficulty;
  partial: number;
  createdAt: number;
}

export async function fetchGameBoard(
  gameId: string,
  difficulty: Difficulty,
): Promise<{ scores: GameBoardEntry[]; stats: BoardStats }> {
  try {
    const res = await fetch(`/api/scores?gameId=${encodeURIComponent(gameId)}&difficulty=${encodeURIComponent(difficulty)}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { scores: GameBoardEntry[]; stats: BoardStats };
  } catch {
    return { scores: [], stats: { playersToday: 0, gamesPlayed: 0 } };
  }
}

export async function fetchGrandBoard(): Promise<{ runs: GrandBoardEntry[]; stats: BoardStats }> {
  try {
    const res = await fetch('/api/boards/grand');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { runs: GrandBoardEntry[]; stats: BoardStats };
  } catch {
    return { runs: [], stats: { playersToday: 0, gamesPlayed: 0 } };
  }
}

export async function finishGauntlet(payload: {
  sessionId: string;
  difficulty: Difficulty;
  partial: boolean;
}): Promise<{ total: number; partial: number; rank: number | null }> {
  try {
    const res = await fetch('/api/gauntlet/finish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as { total: number; partial: number; rank: number | null };
  } catch {
    enqueueOffline({ type: 'gauntlet', payload });
    return { total: 0, partial: payload.partial ? 1 : 0, rank: null };
  }
}

export async function submitScore(
  payload: SubmitScorePayload,
): Promise<{ rank: number | null }> {
  try {
    const res = await fetch('/api/scores', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as { rank: number | null };
  } catch {
    enqueueOffline({ type: 'score', payload });
    return { rank: null };
  }
}
