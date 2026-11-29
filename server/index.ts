import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import path from 'node:path';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { getDb, getDbPath } from './db.js';

const PORT = Number(process.env.PORT ?? 4173);
const HOST = process.env.HOST ?? '127.0.0.1';
const APP_VERSION = '0.1.0';

export function buildServer() {
  const app = Fastify({ logger: true });

  // Ensure DB is initialized on startup
  getDb();

  app.get('/api/health', async () => {
    return {
      ok: true,
      version: APP_VERSION,
      db: getDbPath(),
      uptime: Math.floor(process.uptime()),
    };
  });

  // Serve built static SPA in production when dist/ exists
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.register(fastifyStatic, {
      root: distDir,
      prefix: '/',
    });

    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.code(404).send({ error: 'Not found' });
      }
      return reply.sendFile('index.html');
    });
  }

  return app;
}

const isEntrypoint =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const app = buildServer();
  app.listen({ port: PORT, host: HOST }).catch((err) => {
    app.log.error(err);
    process.exit(1);
  });
}
