import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildServer } from '../server/index.js';
import { resetDbForTest } from '../server/db.js';

describe('Sessions API', () => {
  beforeEach(() => {
    process.env.BRAINIAC_DB = ':memory:';
    resetDbForTest();
  });

  afterAll(() => {
    resetDbForTest();
  });

  it('creates a session in SQLite and returns id + startedAt', async () => {
    const app = buildServer();
    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: {
        nickname: '  ADITI  ',
        category: 'student',
        mode: 'quick',
        difficulty: 'hard',
      },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json();
    expect(typeof body.id).toBe('string');
    expect(typeof body.startedAt).toBe('number');
    await app.close();
  });

  it('rejects invalid nickname or category server-side', async () => {
    const app = buildServer();
    const res = await app.inject({
      method: 'POST',
      url: '/api/sessions',
      payload: {
        nickname: 'admin',
        category: 'student',
        mode: 'quick',
        difficulty: 'easy',
      },
    });

    expect(res.statusCode).toBe(400);
    await app.close();
  });

  it('returns null top-today when no scores exist', async () => {
    const app = buildServer();
    const res = await app.inject({
      method: 'GET',
      url: '/api/sessions/top-today',
    });

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ top: null });
    await app.close();
  });
});
