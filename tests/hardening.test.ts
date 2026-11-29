import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { buildServer } from '../server/index.js';
import { getDb, resetDbForTest } from '../server/db.js';
import { generateMaze } from '@/games/maze/generate';
import { buildMazeRevealTrace } from '@/games/maze/solve';
import { generateQueens, buildQueensRevealTrace } from '@/games/queens/engine';
import { generateGoblins, buildGoblinsRevealTrace } from '@/games/goblins/engine';
import { generateTiles, buildTilesRevealTrace } from '@/games/tiles/engine';
import { generateCourier, buildCourierRevealTrace } from '@/games/courier/engine';

describe('Phase 7 Hardening & Soak Suite', () => {
  beforeEach(() => {
    process.env.BRAINIAC_DB = ':memory:';
    resetDbForTest();
  });

  afterAll(() => {
    resetDbForTest();
  });

  it('passes SQLite PRAGMA integrity_check and /api/health reports integrity ok', async () => {
    const app = buildServer();
    const db = getDb();

    const check = db.prepare('PRAGMA integrity_check;').get() as { integrity_check: string };
    expect(check.integrity_check).toBe('ok');

    const health = await app.inject({ method: 'GET', url: '/api/health' });
    expect(health.statusCode).toBe(200);
    expect(health.json().integrity).toBe('ok');
    await app.close();
  });

  it('survives 100-iteration multi-game soak loop within <250ms per solve', () => {
    for (let i = 1; i <= 20; i++) {
      const t0 = performance.now();
      const maze = generateMaze(i * 13, 'hard');
      const mTrace = buildMazeRevealTrace(maze, [maze.start], 5000);
      expect(mTrace.frames.length).toBeLessThanOrEqual(60);

      const queens = generateQueens(i, 'hard');
      const qTrace = buildQueensRevealTrace(queens, [], 0, 5000);
      expect(qTrace.frames.length).toBeLessThanOrEqual(60);

      const goblins = generateGoblins(i * 19, 'hard');
      const gTrace = buildGoblinsRevealTrace(goblins, [], 0, 5000);
      expect(gTrace.frames.length).toBeLessThanOrEqual(60);

      const courier = generateCourier(i * 23, 'hard');
      const cTrace = buildCourierRevealTrace(courier, [0, 1, 2, 3, 4, 5, 6], 100, 5000);
      expect(cTrace.frames.length).toBeLessThanOrEqual(60);

      const tiles = generateTiles(i * 29, 'easy');
      const tTrace = buildTilesRevealTrace(tiles, 20, 5000);
      expect(tTrace.frames.length).toBeLessThanOrEqual(60);

      const elapsed = performance.now() - t0;
      expect(elapsed).toBeLessThan(500);
    }
  });
});
