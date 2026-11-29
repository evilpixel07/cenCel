import fs from 'node:fs';
import path from 'node:path';

const MAX_LOG_BYTES = 10 * 1024 * 1024; // 10 MB
const KEEP_DAYS = 7;

export function getLogDir(): string {
  const dir = path.resolve(process.cwd(), 'logs');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function pruneOldLogs(dir = getLogDir()): void {
  const cutoff = Date.now() - KEEP_DAYS * 24 * 60 * 60 * 1000;
  for (const name of fs.readdirSync(dir)) {
    if (!name.startsWith('brainiac-') || !name.endsWith('.log')) continue;
    const full = path.join(dir, name);
    try {
      const st = fs.statSync(full);
      if (st.mtimeMs < cutoff) fs.unlinkSync(full);
    } catch {
      // ignore pruning errors
    }
  }
}

export function writeServerLog(level: 'INFO' | 'WARN' | 'ERROR', message: string): void {
  if (process.env.BRAINIAC_DB === ':memory:') return;
  try {
    const dir = getLogDir();
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let file = path.join(dir, `brainiac-${stamp}.log`);

    if (fs.existsSync(file) && fs.statSync(file).size >= MAX_LOG_BYTES) {
      file = path.join(dir, `brainiac-${stamp}-${Date.now()}.log`);
    }

    const line = `${new Date().toISOString()} [${level}] ${message}\n`;
    fs.appendFileSync(file, line, 'utf-8');
  } catch {
    // never crash server on log write failure
  }
}
