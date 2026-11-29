import type { DatabaseSync } from 'node:sqlite';

export interface GameBoardRow {
  rank: number;
  id: number;
  sessionId: string;
  nickname: string;
  category: string;
  score: number;
  moves: number | null;
  timeMs: number;
  solved: number;
  createdAt: number;
}

export interface GrandBoardRow {
  rank: number;
  id: number;
  sessionId: string;
  nickname: string;
  category: string;
  total: number;
  difficulty: string;
  partial: number;
  createdAt: number;
}

export function queryGameBoard(
  db: DatabaseSync,
  gameId: string,
  difficulty: string,
  limit = 100,
): GameBoardRow[] {
  const rows = db
    .prepare(
      `SELECT sc.id, sc.session_id AS sessionId, s.nickname, s.category,
              sc.score, sc.moves, sc.time_ms AS timeMs, sc.solved, sc.created_at AS createdAt
       FROM scores sc
       JOIN sessions s ON s.id = sc.session_id
       WHERE sc.game_id = ? AND sc.difficulty = ? AND sc.voided = 0
       ORDER BY sc.score DESC, sc.time_ms ASC, sc.created_at ASC
       LIMIT ?`,
    )
    .all(gameId, difficulty, limit) as Array<Omit<GameBoardRow, 'rank'>>;

  return rows.map((row, idx) => ({ rank: idx + 1, ...row }));
}

export function queryGrandBoard(
  db: DatabaseSync,
  limit = 100,
): GrandBoardRow[] {
  const rows = db
    .prepare(
      `SELECT g.id, g.session_id AS sessionId, s.nickname, s.category,
              g.total, g.difficulty, g.partial, g.created_at AS createdAt
       FROM gauntlet_runs g
       JOIN sessions s ON s.id = g.session_id
       WHERE EXISTS (
         SELECT 1 FROM scores sc WHERE sc.session_id = g.session_id AND sc.voided = 0
       ) OR g.total = 0
       ORDER BY g.partial ASC, g.total DESC, g.created_at ASC
       LIMIT ?`,
    )
    .all(limit) as Array<Omit<GrandBoardRow, 'rank'>>;

  return rows.map((row, idx) => ({ rank: idx + 1, ...row }));
}

export function queryTodayStats(db: DatabaseSync): {
  playersToday: number;
  gamesPlayed: number;
} {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const minTs = startOfDay.getTime();

  const row = db
    .prepare(
      `SELECT COUNT(DISTINCT session_id) AS playersToday,
              COUNT(*) AS gamesPlayed
       FROM scores
       WHERE voided = 0 AND created_at >= ?`,
    )
    .get(minTs) as { playersToday: number; gamesPlayed: number };

  return {
    playersToday: Number(row?.playersToday ?? 0),
    gamesPlayed: Number(row?.gamesPlayed ?? 0),
  };
}

export function finalizeGauntletRun(
  db: DatabaseSync,
  sessionId: string,
  difficulty: string,
  partial: boolean,
): { total: number; partial: number; rank: number } {
  const sumRow = db
    .prepare(
      `SELECT COALESCE(SUM(score), 0) AS total
       FROM scores
       WHERE session_id = ? AND voided = 0`,
    )
    .get(sessionId) as { total: number };

  const total = Number(sumRow?.total ?? 0);
  const partialInt = partial ? 1 : 0;
  const now = Date.now();

  db.prepare(
    `INSERT INTO gauntlet_runs (session_id, total, difficulty, partial, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(sessionId, total, difficulty, partialInt, now);

  db.prepare(`UPDATE sessions SET finished_at = ? WHERE id = ?`).run(now, sessionId);

  const betterCount = db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM gauntlet_runs
       WHERE (partial < ?)
          OR (partial = ? AND total > ?)
          OR (partial = ? AND total = ? AND created_at < ?)`,
    )
    .get(partialInt, partialInt, total, partialInt, total, now) as { cnt: number };

  return {
    total,
    partial: partialInt,
    rank: betterCount.cnt + 1,
  };
}
