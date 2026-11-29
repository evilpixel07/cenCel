import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { getDb, getDbPath } from './db.js';
import {
  finalizeGauntletRun,
  queryGameBoard,
  queryGrandBoard,
  queryTodayStats,
} from './boards.js';
import { registerAdminRoutes } from './admin.js';
import { pruneOldLogs, writeServerLog } from './logger.js';
import { validateNickname } from '../src/content/copy.js';

const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? '127.0.0.1';
const APP_VERSION = '1.0.0';

const VALID_CATEGORIES = new Set(['student', 'college', 'faculty', 'guest']);
const VALID_MODES = new Set(['quick', 'gauntlet']);
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);
const VALID_GAME_IDS = new Set(['maze', 'goblins', 'tiles', 'courier', 'queens']);

export function buildServer() {
  const app = Fastify({ logger: true });

  // Ensure DB and migrations are initialized on startup
  const db = getDb();
  pruneOldLogs();
  writeServerLog('INFO', 'Brainiac Arcade server initialized');

  registerAdminRoutes(app, db, APP_VERSION);

  app.get('/api/health', async () => {
    const check = db.prepare('PRAGMA integrity_check;').get() as { integrity_check: string };
    return {
      ok: check.integrity_check === 'ok',
      integrity: check.integrity_check,
      version: APP_VERSION,
      db: getDbPath(),
      uptime: Math.floor(process.uptime()),
    };
  });

  app.post<{
    Body: {
      nickname?: string;
      category?: string;
      mode?: string;
      difficulty?: string;
    };
  }>('/api/sessions', async (request, reply) => {
    const { nickname = '', category = '', mode = '', difficulty = '' } = request.body ?? {};

    const nickCheck = validateNickname(String(nickname));
    if (!nickCheck.valid) {
      return reply.code(400).send({ error: nickCheck.error });
    }
    if (!VALID_CATEGORIES.has(category)) {
      return reply.code(400).send({ error: 'Invalid category' });
    }
    if (!VALID_MODES.has(mode)) {
      return reply.code(400).send({ error: 'Invalid mode' });
    }
    if (!VALID_DIFFICULTIES.has(difficulty)) {
      return reply.code(400).send({ error: 'Invalid difficulty' });
    }

    const id = crypto.randomUUID();
    const startedAt = Date.now();

    const stmt = db.prepare(
      `INSERT INTO sessions (id, nickname, category, mode, difficulty, started_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    stmt.run(id, nickCheck.value, category, mode, difficulty, startedAt);

    return reply.code(201).send({ id, startedAt });
  });

  app.post<{
    Body: {
      sessionId?: string;
      gameId?: string;
      difficulty?: string;
      score?: number;
      solved?: boolean;
      moves?: number;
      timeMs?: number;
      optimal?: number;
      gauntletRound?: number;
      partial?: boolean;
    };
  }>('/api/scores', async (request, reply) => {
    const body = request.body ?? {};
    const sessionId = String(body.sessionId ?? '');
    const gameId = String(body.gameId ?? '');
    const difficulty = String(body.difficulty ?? '');
    const score = Math.max(0, Math.round(Number(body.score ?? 0)));
    const solved = body.solved ? 1 : 0;
    const moves = body.moves !== undefined ? Math.round(Number(body.moves)) : null;
    const timeMs = Math.max(0, Math.round(Number(body.timeMs ?? 0)));
    const optimal = body.optimal !== undefined ? Math.round(Number(body.optimal)) : null;
    const gauntletRound =
      body.gauntletRound !== undefined ? Math.round(Number(body.gauntletRound)) : null;
    const partial = body.partial ? 1 : 0;

    if (!sessionId || !VALID_GAME_IDS.has(gameId) || !VALID_DIFFICULTIES.has(difficulty)) {
      return reply.code(400).send({ error: 'Invalid score payload' });
    }

    const sessionExists = db
      .prepare('SELECT id FROM sessions WHERE id = ?')
      .get(sessionId);

    if (!sessionExists) {
      return reply.code(404).send({ error: 'Session not found' });
    }

    const now = Date.now();
    db.prepare(
      `INSERT INTO scores (session_id, game_id, difficulty, score, solved, moves, time_ms, optimal, gauntlet_round, partial, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      sessionId,
      gameId,
      difficulty,
      score,
      solved,
      moves,
      timeMs,
      optimal,
      gauntletRound,
      partial,
      now,
    );

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const minTs = startOfDay.getTime();

    const betterCount = db
      .prepare(
        `SELECT COUNT(*) AS cnt FROM scores
         WHERE game_id = ? AND difficulty = ? AND voided = 0 AND created_at >= ?
           AND (score > ? OR (score = ? AND time_ms < ?))`,
      )
      .get(gameId, difficulty, minTs, score, score, timeMs) as { cnt: number };

    return reply.code(201).send({ rank: betterCount.cnt + 1 });
  });

  app.get<{
    Querystring: { gameId?: string; difficulty?: string };
  }>('/api/scores', async (request) => {
    const { gameId = 'maze', difficulty = 'easy' } = request.query ?? {};
    return {
      scores: queryGameBoard(db, gameId, difficulty, 100),
      stats: queryTodayStats(db),
    };
  });

  app.get('/api/boards/grand', async () => {
    return {
      runs: queryGrandBoard(db, 100),
      stats: queryTodayStats(db),
    };
  });

  app.post<{
    Body: {
      sessionId?: string;
      difficulty?: string;
      partial?: boolean;
    };
  }>('/api/gauntlet/finish', async (request, reply) => {
    const body = request.body ?? {};
    const sessionId = String(body.sessionId ?? '');
    const difficulty = String(body.difficulty ?? '');
    const partial = Boolean(body.partial);

    if (!sessionId || !VALID_DIFFICULTIES.has(difficulty)) {
      return reply.code(400).send({ error: 'Invalid gauntlet payload' });
    }

    const sessionExists = db
      .prepare('SELECT id FROM sessions WHERE id = ?')
      .get(sessionId);

    if (!sessionExists) {
      return reply.code(404).send({ error: 'Session not found' });
    }

    const result = finalizeGauntletRun(db, sessionId, difficulty, partial);
    return reply.code(201).send(result);
  });

  app.get('/api/sessions/top-today', async () => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const minTs = startOfDay.getTime();

    const row = db
      .prepare(
        `SELECT s.nickname, s.category, sc.score, sc.game_id AS gameId
         FROM scores sc
         JOIN sessions s ON s.id = sc.session_id
         WHERE sc.voided = 0 AND sc.created_at >= ?
         ORDER BY sc.score DESC, sc.time_ms ASC
         LIMIT 1`,
      )
      .get(minTs) as
      | { nickname: string; category: string; score: number; gameId: string }
      | undefined;

    return { top: row ?? null };
  });

  // Serve built static SPA in production when dist/ exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.register(fastifyStatic, {
      root: distDir,
      prefix: '/',
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.code(404).send({ error: 'Not found' });
      }
      return reply.sendFile('index.html');
    });
  }

  return app;
}

const isEntrypoint =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const app = buildServer();
  app.listen({ port: PORT, host: HOST }).catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
}
