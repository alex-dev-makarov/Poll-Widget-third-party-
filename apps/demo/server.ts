import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';

// Імітує чужий сайт. Інший порт означає інший origin.
const app = new Hono();
app.use('/*', serveStatic({ root: './public' }));
serve({ fetch: app.fetch, port: 2000 }, () => console.log('demo host: http://localhost:2000'));