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
