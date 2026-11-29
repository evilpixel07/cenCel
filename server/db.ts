import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';

const isDev = process.env.NODE_ENV !== 'production';
const dbFilename = process.env.BRAINIAC_DB ?? (isDev ? 'dev.db' : 'brainiac.db');
const dbPath = path.resolve(process.cwd(), dbFilename);

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  dbInstance = db;
  return db;
}

export function getDbPath(): string {
  return dbPath;
}
