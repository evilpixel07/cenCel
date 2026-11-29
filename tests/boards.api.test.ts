import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildServer } from '../server/index.js';
import { getDb, resetDbForTest } from '../server/db.js';
import { finalizeGauntletRun, queryGameBoard, queryGrandBoard } from '../server/boards.js';

describe('Boards & Gauntlet API (Phase 5)', () => {
  beforeEach(() => {
    process.env.BRAINIAC_DB = ':memory:';
    resetDbForTest();
  });

  afterAll(() => {
    resetDbForTest();
  });

  it('ranks scores descending by score then ascending by timeMs, excluding voided rows', async () => {
    const app = buildServer();
    const db = getDb();

    const s1 = (
      await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload: { nickname: 'ALICE', category: 'student', mode: 'quick', difficulty: 'medium' },
      })
    ).json().id as string;

    const s2 = (
      await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload: { nickname: 'BOB', category: 'faculty', mode: 'quick', difficulty: 'medium' },
      })
    ).json().id as string;

    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: s1, gameId: 'maze', difficulty: 'medium', score: 1500, solved: true, moves: 22, timeMs: 30000, optimal: 20 },
    });
    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: s2, gameId: 'maze', difficulty: 'medium', score: 1500, solved: true, moves: 22, timeMs: 25000, optimal: 20 },
    });

    // Void Bob's score and verify Alice becomes #1
    let board = queryGameBoard(db, 'maze', 'medium');
    expect(board.map((r) => [r.rank, r.nickname])).toEqual([
      [1, 'BOB'],
      [2, 'ALICE'],
    ]);

    db.prepare('UPDATE scores SET voided = 1 WHERE session_id = ?').run(s2);
    board = queryGameBoard(db, 'maze', 'medium');
    expect(board.map((r) => [r.rank, r.nickname])).toEqual([[1, 'ALICE']]);

    await app.close();
  });

  it('computes Gauntlet total from stored scores and ranks partial runs below full runs (D-06)', async () => {
    const app = buildServer();
    const db = getDb();

    const fullSid = (
      await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload: { nickname: 'FULL_RUN', category: 'student', mode: 'gauntlet', difficulty: 'easy' },
      })
    ).json().id as string;

    const partSid = (
      await app.inject({
        method: 'POST',
        url: '/api/sessions',
        payload: { nickname: 'PART_RUN', category: 'student', mode: 'gauntlet', difficulty: 'easy' },
      })
    ).json().id as string;

    // Both earn 2000 total, but PART_RUN quits early
    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: fullSid, gameId: 'maze', difficulty: 'easy', score: 1000, solved: true, moves: 15, timeMs: 10000, optimal: 15 },
    });
    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: fullSid, gameId: 'goblins', difficulty: 'easy', score: 1000, solved: true, moves: 4, timeMs: 10000, optimal: 100 },
    });

    await app.inject({
      method: 'POST',
      url: '/api/scores',
      payload: { sessionId: partSid, gameId: 'maze', difficulty: 'easy', score: 2000, solved: true, moves: 15, timeMs: 5000, optimal: 15 },
    });

    const partialRes = finalizeGauntletRun(db, partSid, 'easy', true);
    const fullRes = finalizeGauntletRun(db, fullSid, 'easy', false);

    expect(fullRes.total).toBe(2000);
    expect(partialRes.total).toBe(2000);

    const grand = queryGrandBoard(db);
    expect(grand.map((r) => [r.rank, r.nickname, r.partial])).toEqual([
      [1, 'FULL_RUN', 0],
      [2, 'PART_RUN', 1],
    ]);

    await app.close();
  });
});
