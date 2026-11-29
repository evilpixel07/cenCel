import type { DatabaseSync as DatabaseSyncType } from 'node:sqlite';
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';

const require = createRequire(import.meta.url);
const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');

const isDev = process.env.NODE_ENV !== 'production';
const dbFilename = process.env.BRAINIAC_DB ?? (isDev ? 'dev.db' : 'brainiac.db');
const dbPath =
  dbFilename === ':memory:' ? ':memory:' : path.resolve(process.cwd(), dbFilename);

let dbInstance: DatabaseSyncType | null = null;

function runMigrations(db: DatabaseSyncType): void {
  const migrationPath = path.resolve(process.cwd(), 'server', 'migrations', '001_init.sql');
  if (fs.existsSync(migrationPath)) {
    const sql = fs.readFileSync(migrationPath, 'utf-8');
    db.exec(sql);
  }
}

export function getDb(): DatabaseSyncType {
  if (dbInstance) return dbInstance;

  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  runMigrations(db);

  dbInstance = db;
  return db;
}

export function resetDbForTest(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function getDbPath(): string {
  return dbPath;
}
