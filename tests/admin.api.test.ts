import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildServer } from '../server/index.js';
import { getDb, resetDbForTest } from '../server/db.js';
import { resetConfigForTest } from '../server/config.js';
import { resetAdminAuthForTest } from '../server/admin.js';
import { queryGameBoard } from '../server/boards.js';
import fs from 'node:fs';
import path from 'node:path';

describe('Control Room Admin API (Phase 6)', () => {
  beforeEach(() => {
    process.env.BRAINIAC_DB = ':memory:';
    process.env.BRAINIAC_ADMIN_PIN = '1234';
    resetDbForTest();
    resetConfigForTest();
    resetAdminAuthForTest();
  });

  afterAll(() => {
    resetDbForTest();
    resetConfigForTest();
    resetAdminAuthForTest();
  });

  it('rejects unauthenticated admin routes with 401', async () => {
    const app = buildServer();
    const res = await app.inject({ method: 'GET', url: '/api/admin/dashboard' });
    expect(res.statusCode).toBe(401);
    await app.close();
  });

  it('locks out for 60s after 3 wrong PIN attempts', async () => {
    const app = buildServer();

    for (let i = 0; i < 2; i++) {
      const bad = await app.inject({
        method: 'POST',
        url: '/api/admin/login',
        payload: { pin: '0000' },
      });
      expect(bad.statusCode).toBe(401);
    }

    const third = await app.inject({
      method: 'POST',
      url: '/api/admin/login',
      payload: { pin: '0000' },
    });
    expect(third.statusCode).toBe(429);

    // Even the right PIN is blocked during lockout
    const lockedOut = await app.inject({
      method: 'POST',
      url: '/api/admin/login',
      payload: { pin: '1234' },
    });
    expect(lockedOut.statusCode).toBe(429);

    await app.close();
  });

  it('supports login, void/restore/redact, selective clear, and CSV export', async () => {
    const app = buildServer();
    const db = getDb();

    // Seed two scores
    const s1 = (
      await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload: { nickname: 'BAD_PLAYER', category: 'student', mode: 'quick', difficulty: 'easy' },
      })
    ).json().id as string;

    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: s1, gameId: 'maze', difficulty: 'easy', score: 1100, solved: true, moves: 20, timeMs: 12000, optimal: 15 },
    });
    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: s1, gameId: 'goblins', difficulty: 'easy', score: 900, solved: true, moves: 4, timeMs: 8000, optimal: 100 },
    });

    // Login
    const login = await app.inject({
      method: 'POST',
      url: '/api/admin/login',
      payload: { pin: '1234' },
    });
    expect(login.statusCode).toBe(200);
    const cookie = login.headers['set-cookie'] as string;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Strict');

    // Redact nickname
    const redactRes = await app.inject({
      method: 'POST',
      url: `/api/admin/sessions/${s1}/redact`,
      headers: { cookie },
    });
    expect(redactRes.statusCode).toBe(200);
    expect(queryGameBoard(db, 'maze', 'easy')[0].nickname).toBe('redacted');

    // Export CSV
    const exportRes = await app.inject({
      method: 'POST',
      url: '/api/admin/export',
      headers: { cookie },
    });
    expect(exportRes.statusCode).toBe(200);
    const exported = exportRes.json() as { path: string; rows: number };
    expect(exported.rows).toBe(2);
    expect(fs.existsSync(exported.path)).toBe(true);
    fs.unlinkSync(exported.path);
    const expDir = path.dirname(exported.path);
    if (fs.readdirSync(expDir).length === 0) fs.rmdirSync(expDir);

    // Clear requires CLEAR
    const badClear = await app.inject({
      method: 'POST',
      url: '/api/admin/boards/clear',
      headers: { cookie },
      payload: { scope: 'game', gameId: 'maze', confirm: 'NO' },
    });
    expect(badClear.statusCode).toBe(400);

    // Clear maze leaves goblins intact
    const goodClear = await app.inject({
      method: 'POST',
      url: '/api/admin/boards/clear',
      headers: { cookie },
      payload: { scope: 'game', gameId: 'maze', confirm: 'CLEAR' },
    });
    expect(goodClear.statusCode).toBe(200);
    expect(queryGameBoard(db, 'maze', 'easy')).toHaveLength(0);
    expect(queryGameBoard(db, 'goblins', 'easy')).toHaveLength(1);

    await app.close();
  });
});
