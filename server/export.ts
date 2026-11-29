import type { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

function sanitizeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  // Neutralize spreadsheet formula injection and escape double quotes
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportScoresCsv(
  db: DatabaseSync,
  exportDir = path.resolve(process.cwd(), 'exports'),
): { path: string; rows: number } {
  if (!fs.existsSync(exportDir)) {
    fs.mkdirSync(exportDir, { recursive: true });
  }

  const rows = db
    .prepare(
      `SELECT sc.id, sc.session_id, s.nickname, s.category, s.mode,
              sc.game_id, sc.difficulty, sc.score, sc.solved, sc.moves,
              sc.time_ms, sc.optimal, sc.gauntlet_round, sc.partial, sc.voided, sc.created_at
       FROM scores sc
       JOIN sessions s ON s.id = sc.session_id
       ORDER BY sc.created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  const headers = [
    'id',
    'session_id',
    'nickname',
    'category',
    'mode',
    'game_id',
    'difficulty',
    'score',
    'solved',
    'moves',
    'time_ms',
    'optimal',
    'gauntlet_round',
    'partial',
    'voided',
    'created_at',
  ];

  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((h) => sanitizeCsvCell(row[h])).join(','));
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const filename = `brainiac-scores-${stamp}.csv`;
  const filePath = path.join(exportDir, filename);
  fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');

  return { path: filePath, rows: rows.length };
}
