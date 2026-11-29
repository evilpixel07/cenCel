import { describe, expect, it } from 'vitest';
import { generateMaze } from '@/games/maze/generate';
import { buildMazeRevealTrace, solveMazeOptimal } from '@/games/maze/solve';
import { DIR_E, DIR_N, DIR_S, DIR_W, type MazeInstance } from '@/games/maze/types';
import type { Difficulty } from '@/games/types';

/**
 * Independent Dijkstra oracle written in the test file (A-001 / A-002).
 * Never shares solver code with src/games/maze/solve.ts.
 */
function dijkstraOracleSteps(inst: MazeInstance): number {
  const { width, height, cells, start, exit } = inst;
  const total = width * height;
  const INF = 1_000_000_000;
  const dist = new Int32Array(total).fill(INF);
  const used = new Uint8Array(total);
  const startIdx = start.y * width + start.x;
  const exitIdx = exit.y * width + exit.x;
  dist[startIdx] = 0;

  const dirs = [
    { dx: 0, dy: -1, bit: DIR_N },
    { dx: 1, dy: 0, bit: DIR_E },
    { dx: 0, dy: 1, bit: DIR_S },
    { dx: -1, dy: 0, bit: DIR_W },
  ];

  for (let step = 0; step < total; step++) {
    let u = -1;
    let best = INF;
    for (let i = 0; i < total; i++) {
      if (!used[i] && dist[i] < best) {
        best = dist[i];
        u = i;
      }
    }
    if (u === -1 || u === exitIdx) break;
    used[u] = 1;

    const ux = u % width;
    const uy = Math.floor(u / width);
    const mask = cells[u];

    for (const d of dirs) {
      if ((mask & d.bit) === 0) continue;
      const v = (uy + d.dy) * width + (ux + d.dx);
      if (dist[u] + 1 < dist[v]) {
        dist[v] = dist[u] + 1;
      }
    }
  }

  return dist[exitIdx] === INF ? Infinity : dist[exitIdx];
}

describe('Maze oracle & performance tests (A-001, A-002, A-007, NFR-004)', () => {
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

  for (const difficulty of difficulties) {
    it(`matches Dijkstra oracle across 20 seeds on ${difficulty}`, () => {
      for (let seed = 1; seed <= 20; seed++) {
        const inst = generateMaze(seed * 97, difficulty);
        const oracle = dijkstraOracleSteps(inst);
        const solved = solveMazeOptimal(inst);

        expect(oracle).toBeGreaterThan(0);
        expect(oracle).toBeLessThan(Infinity);
        expect(solved.optimalSteps).toBe(oracle);
        expect(solved.path[0]).toEqual(inst.start);
        expect(solved.path[solved.path.length - 1]).toEqual(inst.exit);
      }
    });
  }

  it('builds reveal trace under 250ms and <= 60 frames at hard difficulty', () => {
    const inst = generateMaze(12345, 'hard');
    const t0 = performance.now();
    const trace = buildMazeRevealTrace(inst, [inst.start], 5000);
    const dt = performance.now() - t0;

    expect(dt).toBeLessThan(250);
    expect(trace.frames.length).toBeGreaterThan(0);
    expect(trace.frames.length).toBeLessThanOrEqual(60);
  });
});
