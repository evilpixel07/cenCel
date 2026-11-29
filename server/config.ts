import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface ArcadeConfig {
  idleTimeoutMs: number;
  soundEnabled: boolean;
  categories: string[];
  maxScoresPerBoard: number;
  pinHash: string;
  cookieSecret: string;
}

const DEFAULT_PIN = process.env.BRAINIAC_ADMIN_PIN ?? '1234';

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(pin, salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPinHash(pin: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(pin, salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function getConfigPath(): string {
  if (process.env.BRAINIAC_CONFIG) {
    return path.resolve(process.cwd(), process.env.BRAINIAC_CONFIG);
  }
  return path.resolve(process.cwd(), 'arcade.config.json');
}

let memoryConfig: ArcadeConfig | null = null;

export function loadConfig(): ArcadeConfig {
  if (process.env.BRAINIAC_DB === ':memory:') {
    if (!memoryConfig) {
      memoryConfig = {
        idleTimeoutMs: 45_000,
        soundEnabled: false,
        categories: ['student', 'college', 'faculty', 'guest'],
        maxScoresPerBoard: 100,
        pinHash: hashPin(DEFAULT_PIN),
        cookieSecret: crypto.randomBytes(32).toString('hex'),
      };
    }
    return memoryConfig;
  }

  const cfgPath = getConfigPath();
  if (fs.existsSync(cfgPath)) {
    const raw = fs.readFileSync(cfgPath, 'utf-8');
    return JSON.parse(raw) as ArcadeConfig;
  }

  const initial: ArcadeConfig = {
    idleTimeoutMs: 45_000,
    soundEnabled: false,
    categories: ['student', 'college', 'faculty', 'guest'],
    maxScoresPerBoard: 100,
    pinHash: hashPin(DEFAULT_PIN),
    cookieSecret: crypto.randomBytes(32).toString('hex'),
  };

  fs.writeFileSync(cfgPath, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

export function saveConfig(next: ArcadeConfig): void {
  if (process.env.BRAINIAC_DB === ':memory:') {
    memoryConfig = next;
    return;
  }
  const cfgPath = getConfigPath();
  fs.writeFileSync(cfgPath, JSON.stringify(next, null, 2), 'utf-8');
}

export function resetConfigForTest(): void {
  memoryConfig = null;
}
