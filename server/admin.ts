import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import { getDbPath } from './db.js';
import { hashPin, loadConfig, saveConfig, verifyPinHash } from './config.js';
import { exportScoresCsv } from './export.js';

const COOKIE_NAME = 'brainiac_admin';
const SESSION_IDLE_MS = 30 * 60 * 1000;
const LOCKOUT_MS = 60 * 1000;
const MAX_ATTEMPTS = 3;

interface AuthState {
  failedAttempts: number;
  lockedUntil: number;
}

const authStateByProcess: AuthState = {
  failedAttempts: 0,
  lockedUntil: 0,
};

export function resetAdminAuthForTest(): void {
  authStateByProcess.failedAttempts = 0;
  authStateByProcess.lockedUntil = 0;
}

function signToken(payloadStr: string, secret: string): string {
  const sig = crypto.createHmac('sha256', secret).update(payloadStr).digest('hex');
  return `${Buffer.from(payloadStr, 'utf-8').toString('base64url')}.${sig}`;
}

function verifyToken(token: string, secret: string): { valid: boolean; exp?: number } {
  const dot = token.indexOf('.');
  if (dot <= 0) return { valid: false };
  const b64 = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  let payloadStr: string;
  try {
    payloadStr = Buffer.from(b64, 'base64url').toString('utf-8');
  } catch {
    return { valid: false };
  }
  const expectedSig = crypto.createHmac('sha256', secret).update(payloadStr).digest('hex');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false };
  }
  try {
    const parsed = JSON.parse(payloadStr) as { exp: number };
    if (Date.now() > parsed.exp) return { valid: false };
    return { valid: true, exp: parsed.exp };
  } catch {
    return { valid: false };
  }
}

function parseCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function isAuthenticated(request: FastifyRequest): boolean {
  const cfg = loadConfig();
  const token = parseCookie(request.headers.cookie, COOKIE_NAME);
  if (!token) return false;
  return verifyToken(token, cfg.cookieSecret).valid;
}

function setAdminCookie(reply: FastifyReply, secret: string): void {
  const exp = Date.now() + SESSION_IDLE_MS;
  const token = signToken(JSON.stringify({ role: 'admin', exp }), secret);
  reply.header(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${Math.floor(SESSION_IDLE_MS / 1000)}`,
  );
}

function requireAdmin(request: FastifyRequest, reply: FastifyReply): boolean {
  if (!isAuthenticated(request)) {
    void reply.code(401).send({ error: 'Unauthorized' });
    return false;
  }
  const cfg = loadConfig();
  setAdminCookie(reply, cfg.cookieSecret);
  return true;
}

function getFreeDiskMb(dbPath: string): number {
  try {
    const target = dbPath === ':memory:' ? process.cwd() : dbPath;
    const stats = fs.statfsSync(target);
    return Math.round((stats.bavail * stats.bsize) / (1024 * 1024));
  } catch {
    return 0;
  }
}

export function registerAdminRoutes(
  app: FastifyInstance,
  db: DatabaseSync,
  appVersion: string,
): void {
  app.get('/api/admin/status', async (request) => {
    const now = Date.now();
    const lockedRemainingSec =
      authStateByProcess.lockedUntil > now
        ? Math.ceil((authStateByProcess.lockedUntil - now) / 1000)
        : 0;
    return {
      authenticated: isAuthenticated(request),
      lockedRemainingSec,
    };
  });

  app.post<{ Body: { pin?: string } }>('/api/admin/login', async (request, reply) => {
    const now = Date.now();
    if (authStateByProcess.lockedUntil > now) {
      const remaining = Math.ceil((authStateByProcess.lockedUntil - now) / 1000);
      return reply.code(429).send({
        error: `Locked. Try again in ${remaining}s.`,
        lockedRemainingSec: remaining,
      });
    }

    const pin = String(request.body?.pin ?? '');
    const cfg = loadConfig();

    if (!verifyPinHash(pin, cfg.pinHash)) {
      authStateByProcess.failedAttempts += 1;
      if (authStateByProcess.failedAttempts >= MAX_ATTEMPTS) {
        authStateByProcess.lockedUntil = now + LOCKOUT_MS;
        authStateByProcess.failedAttempts = 0;
        return reply.code(429).send({
          error: 'Locked. Try again in 60s.',
          lockedRemainingSec: 60,
        });
      }
      return reply.code(401).send({
        error: 'Invalid PIN',
        attemptsRemaining: MAX_ATTEMPTS - authStateByProcess.failedAttempts,
      });
    }

    authStateByProcess.failedAttempts = 0;
    authStateByProcess.lockedUntil = 0;
    setAdminCookie(reply, cfg.cookieSecret);
    return { ok: true };
  });

  app.post('/api/admin/logout', async (_request, reply) => {
    reply.header('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
    return { ok: true };
  });

  app.get('/api/admin/dashboard', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;

    const sessRow = db.prepare('SELECT COUNT(*) AS cnt FROM sessions').get() as { cnt: number };
    const gamesRow = db
      .prepare('SELECT COUNT(*) AS cnt, COALESCE(SUM(solved), 0) AS solvedCnt, COALESCE(MAX(score), 0) AS topScore FROM scores WHERE voided = 0')
      .get() as { cnt: number; solvedCnt: number; topScore: number };

    const totalGames = Number(gamesRow.cnt ?? 0);
    const solveRate = totalGames > 0 ? Math.round((Number(gamesRow.solvedCnt) / totalGames) * 100) : 0;
    const dbPath = getDbPath();

    return {
      sessions: Number(sessRow.cnt ?? 0),
      games: totalGames,
      solveRate,
      topScore: Number(gamesRow.topScore ?? 0),
      version: appVersion,
      dbPath,
      freeMb: getFreeDiskMb(dbPath),
    };
  });

  app.get<{ Querystring: { gameId?: string; difficulty?: string } }>(
    '/api/admin/scores',
    async (request, reply) => {
      if (!requireAdmin(request, reply)) return;

      const { gameId, difficulty } = request.query ?? {};
      const clauses: string[] = [];
      const params: string[] = [];

      if (gameId && gameId !== 'all') {
        clauses.push('sc.game_id = ?');
        params.push(gameId);
      }
      if (difficulty && difficulty !== 'all') {
        clauses.push('sc.difficulty = ?');
        params.push(difficulty);
      }

      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(
          `SELECT sc.id, sc.session_id AS sessionId, s.nickname, s.category,
                  sc.game_id AS gameId, sc.difficulty, sc.score, sc.solved,
                  sc.voided, sc.created_at AS createdAt
           FROM scores sc
           JOIN sessions s ON s.id = sc.session_id
           ${where}
           ORDER BY sc.created_at DESC
           LIMIT 200`,
        )
        .all(...params);

      return { scores: rows };
    },
  );

  app.post<{ Params: { id: string } }>('/api/admin/scores/:id/void', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    db.prepare('UPDATE scores SET voided = 1 WHERE id = ?').run(Number(request.params.id));
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/api/admin/scores/:id/restore', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    db.prepare('UPDATE scores SET voided = 0 WHERE id = ?').run(Number(request.params.id));
    return { ok: true };
  });

  app.post<{ Params: { id: string } }>('/api/admin/sessions/:id/redact', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    db.prepare('UPDATE sessions SET nickname = ? WHERE id = ?').run('redacted', request.params.id);
    return { ok: true };
  });

  app.post<{
    Body: { scope?: 'game' | 'grand' | 'all'; gameId?: string; confirm?: string };
  }>('/api/admin/boards/clear', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    const { scope, gameId, confirm } = request.body ?? {};
    if (confirm !== 'CLEAR') {
      return reply.code(400).send({ error: 'Confirmation phrase CLEAR required' });
    }

    db.exec('BEGIN IMMEDIATE;');
    try {
      if (scope === 'game' && gameId) {
        db.prepare('DELETE FROM scores WHERE game_id = ?').run(gameId);
      } else if (scope === 'grand') {
        db.exec('DELETE FROM gauntlet_runs;');
      } else if (scope === 'all') {
        db.exec('DELETE FROM scores; DELETE FROM gauntlet_runs; DELETE FROM sessions;');
      } else {
        db.exec('ROLLBACK;');
        return reply.code(400).send({ error: 'Invalid clear scope' });
      }
      db.exec('COMMIT;');
      return { ok: true };
    } catch (err) {
      db.exec('ROLLBACK;');
      throw err;
    }
  });

  app.get('/api/admin/settings', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    const cfg = loadConfig();
    return {
      idleTimeoutMs: cfg.idleTimeoutMs,
      soundEnabled: cfg.soundEnabled,
      categories: cfg.categories,
      maxScoresPerBoard: cfg.maxScoresPerBoard,
    };
  });

  app.post<{
    Body: {
      idleTimeoutMs?: number;
      soundEnabled?: boolean;
      maxScoresPerBoard?: number;
      newPin?: string;
    };
  }>('/api/admin/settings', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    const cfg = loadConfig();
    const body = request.body ?? {};

    const next = {
      ...cfg,
      idleTimeoutMs:
        body.idleTimeoutMs !== undefined
          ? Math.max(10_000, Math.min(300_000, Math.round(body.idleTimeoutMs)))
          : cfg.idleTimeoutMs,
      soundEnabled:
        body.soundEnabled !== undefined ? Boolean(body.soundEnabled) : cfg.soundEnabled,
      maxScoresPerBoard:
        body.maxScoresPerBoard !== undefined
          ? Math.max(10, Math.min(500, Math.round(body.maxScoresPerBoard)))
          : cfg.maxScoresPerBoard,
      pinHash:
        body.newPin && body.newPin.trim().length >= 4
          ? hashPin(body.newPin.trim())
          : cfg.pinHash,
    };

    saveConfig(next);
    return {
      ok: true,
      idleTimeoutMs: next.idleTimeoutMs,
      soundEnabled: next.soundEnabled,
      maxScoresPerBoard: next.maxScoresPerBoard,
    };
  });

  app.post('/api/admin/export', async (request, reply) => {
    if (!requireAdmin(request, reply)) return;
    const result = exportScoresCsv(db);
    return result;
  });
}
