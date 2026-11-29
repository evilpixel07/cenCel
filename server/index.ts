import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { getDb, getDbPath } from './db.js';
import { validateNickname } from '../src/content/copy.js';

const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? '127.0.0.1';
const APP_VERSION = '0.1.0';

const VALID_CATEGORIES = new Set(['student', 'college', 'faculty', 'guest']);
const VALID_MODES = new Set(['quick', 'gauntlet']);
const VALID_DIFFICULTIES = new Set(['easy', 'medium', 'hard']);

export function buildServer() {
  const app = Fastify({ logger: true });

  // Ensure DB and migrations are initialized on startup
  const db = getDb();

  app.get('/api/health', async () => {
    return {
      ok: true,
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
