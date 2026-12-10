import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';

import { Hono } from 'hono';
import { cors } from 'hono/cors';

import { MemoryStore } from './memory-store.js';
import { createApi } from './routes.js';

const store = new MemoryStore();

const app = new Hono();

app.use('/api/*', cors({ origin: '*' }));
app.route('/api', createApi(store))

app.use('/w/*', async (c, next) => {
  await next();
  c.header('Content-Security-Policy', 'frame-ancestors *');
});

const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../widget/dist');
app.use(
  '/w/*',
  serveStatic({
    root: path.relative(process.cwd(), distDir) || '.',
    rewriteRequestPath: (p) => p.replace(/^\/w/, ''),
  }),
);

serve({ fetch: app.fetch, port: 3001 }, () => console.log('http://localhost:3001'));