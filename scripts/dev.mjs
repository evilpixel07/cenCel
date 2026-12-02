import { spawn } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';

const SERVER_PORT = Number(process.env.PORT ?? 4173);
const SERVER_HOST = process.env.HOST ?? '127.0.0.1';

function isPortListening(host, port) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => {
      resolve(false);
    });
  });
}

async function main() {
  const children = [];
  let shuttingDown = false;

  const shutdown = (code = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    for (const child of children) {
      if (!child.killed) {
        child.kill('SIGTERM');
      }
    }
    process.exit(code);
  };

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  const backendAlreadyUp = await isPortListening(SERVER_HOST, SERVER_PORT);
  if (!backendAlreadyUp) {
    const tsxCli = path.resolve(process.cwd(), 'node_modules/tsx/dist/cli.mjs');
    const backend = spawn(process.execPath, [tsxCli, 'watch', 'server/index.ts'], {
      stdio: 'inherit',
    });
    children.push(backend);
    backend.on('exit', (code) => {
      if (!shuttingDown && code !== 0) {
        shutdown(code ?? 1);
      }
    });
  }

  const viteCli = path.resolve(process.cwd(), 'node_modules/vite/bin/vite.js');
  const vite = spawn(process.execPath, [viteCli], {
    stdio: 'inherit',
  });
  children.push(vite);
  vite.on('exit', (code) => {
    shutdown(code ?? 0);
  });
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack ?? err.message : String(err)}\n`);
  process.exit(1);
});
