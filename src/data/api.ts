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

type QueuedEntry =
  | { type: 'session'; payload: CreateSessionPayload; localId: string }
  | { type: 'score'; payload: SubmitScorePayload }
  | { type: 'gauntlet'; payload: { sessionId: string; difficulty: Difficulty; partial: boolean } };

function enqueueOffline(entry: QueuedEntry): void {
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    const arr: QueuedEntry[] = raw ? JSON.parse(raw) : [];
    arr.push(entry);
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(arr));
  } catch {
    // ignore storage errors
  }
}

export async function flushOfflineQueue(): Promise<number> {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(QUEUE_KEY);
  } catch {
    return 0;
  }
  if (!raw) return 0;

  let queue: QueuedEntry[];
  try {
    queue = JSON.parse(raw) as QueuedEntry[];
  } catch {
    return 0;
  }
  if (queue.length === 0) return 0;

  const idMap = new Map<string, string>();
  const remaining: QueuedEntry[] = [];
  let flushed = 0;

  for (const item of queue) {
    try {
      if (item.type === 'session') {
        const res = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(item.payload),
        });
        if (!res.ok) throw new Error('session retry failed');
        const created = (await res.json()) as CreateSessionResponse;
        idMap.set(item.localId, created.id);
        flushed++;
      } else if (item.type === 'score') {
        const mappedId = idMap.get(item.payload.sessionId) ?? item.payload.sessionId;
        const res = await fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item.payload, sessionId: mappedId }),
        });
        if (!res.ok && res.status !== 404) throw new Error('score retry failed');
        flushed++;
      } else if (item.type === 'gauntlet') {
        const mappedId = idMap.get(item.payload.sessionId) ?? item.payload.sessionId;
        const res = await fetch('/api/gauntlet/finish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...item.payload, sessionId: mappedId }),
        });
        if (!res.ok && res.status !== 404) throw new Error('gauntlet retry failed');
        flushed++;
      }
    } catch {
      remaining.push(item);
    }
  }

  try {
    if (remaining.length === 0) {
      window.localStorage.removeItem(QUEUE_KEY);
    } else {
      window.localStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    }
  } catch {
    // ignore
  }
  return flushed;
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
    const localId = `local-${crypto.randomUUID()}`;
    enqueueOffline({ type: 'session', payload, localId });
    return {
      id: localId,
      startedAt: Date.now(),
    };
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

export interface AdminDashboard {
  sessions: number;
  games: number;
  solveRate: number;
  topScore: number;
  version: string;
  dbPath: string;
  freeMb: number;
}

export interface AdminScoreRow {
  id: number;
  sessionId: string;
  nickname: string;
  category: string;
  gameId: string;
  difficulty: Difficulty;
  score: number;
  solved: number;
  voided: number;
  createdAt: number;
}

export async function adminStatus(): Promise<{
  authenticated: boolean;
  lockedRemainingSec: number;
  unreachable?: boolean;
}> {
  try {
    const res = await fetch('/api/admin/status');
    const ct = res.headers.get('content-type') ?? '';
    if (!res.ok || !ct.includes('application/json')) {
      return { authenticated: false, lockedRemainingSec: 0, unreachable: true };
    }
    return (await res.json()) as { authenticated: boolean; lockedRemainingSec: number };
  } catch {
    return { authenticated: false, lockedRemainingSec: 0, unreachable: true };
  }
}

export async function adminLogin(
  pin: string,
): Promise<{ ok: boolean; error?: string; lockedRemainingSec?: number }> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin }),
    });
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) {
      return {
        ok: false,
        error: 'Backend server unreachable on port 4173. Start the server with "npm run dev" or "npm run start".',
      };
    }
    const data = (await res.json()) as { ok?: boolean; error?: string; lockedRemainingSec?: number };
    if (!res.ok && res.status >= 500) {
      return {
        ok: false,
        error: data.error ?? 'Backend server error while verifying PIN.',
      };
    }
    return { ok: res.ok && Boolean(data.ok), error: data.error, lockedRemainingSec: data.lockedRemainingSec };
  } catch {
    return {
      ok: false,
      error: 'Cannot reach backend server on port 4173. Start the server with "npm run dev" or "npm run start".',
    };
  }
}

export async function adminLogout(): Promise<void> {
  try {
    await fetch('/api/admin/logout', { method: 'POST' });
  } catch {
    // ignore network failure on logout
  }
}

export async function adminDashboard(): Promise<AdminDashboard | null> {
  try {
    const res = await fetch('/api/admin/dashboard');
    if (!res.ok) return null;
    return (await res.json()) as AdminDashboard;
  } catch {
    return null;
  }
}

export async function adminListScores(gameId = 'all', difficulty = 'all'): Promise<AdminScoreRow[]> {
  try {
    const res = await fetch(`/api/admin/scores?gameId=${encodeURIComponent(gameId)}&difficulty=${encodeURIComponent(difficulty)}`);
    if (!res.ok) return [];
    const data = (await res.json()) as { scores: AdminScoreRow[] };
    return data.scores;
  } catch {
    return [];
  }
}

export async function adminVoidScore(id: number, voided: boolean): Promise<boolean> {
  const res = await fetch(`/api/admin/scores/${id}/${voided ? 'void' : 'restore'}`, { method: 'POST' });
  return res.ok;
}

export async function adminRedactSession(sessionId: string): Promise<boolean> {
  const res = await fetch(`/api/admin/sessions/${encodeURIComponent(sessionId)}/redact`, { method: 'POST' });
  return res.ok;
}

export async function adminClearBoard(payload: { scope: 'game' | 'grand' | 'all'; gameId?: string; confirm: string }): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/boards/clear', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function adminGetSettings(): Promise<{ idleTimeoutMs: number; soundEnabled: boolean; maxScoresPerBoard: number } | null> {
  const res = await fetch('/api/admin/settings');
  if (!res.ok) return null;
  return (await res.json()) as { idleTimeoutMs: number; soundEnabled: boolean; maxScoresPerBoard: number };
}

export async function adminSaveSettings(payload: {
  idleTimeoutMs?: number;
  soundEnabled?: boolean;
  maxScoresPerBoard?: number;
  newPin?: string;
}): Promise<boolean> {
  const res = await fetch('/api/admin/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.ok;
}

export async function adminExportCsv(): Promise<{ path: string; rows: number } | null> {
  const res = await fetch('/api/admin/export', { method: 'POST' });
  if (!res.ok) return null;
  return (await res.json()) as { path: string; rows: number };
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
