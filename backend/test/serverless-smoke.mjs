// Arranca la función de Vercel (api/index.js) sobre el build y la llama por HTTP.
// Uso: TEST_DATABASE_URL=... node test/serverless-smoke.mjs  (después de `npm run build`)
import http from 'node:http';

const url = process.env.TEST_DATABASE_URL;
if (!url || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname)) {
  throw new Error('TEST_DATABASE_URL must point to a local database');
}
process.env.DATABASE_URL = url;
process.env.VERCEL = '1';
process.env.DEMO_MODE = 'true';

const { default: handler } = await import('../../api/index.js');
const server = http.createServer((req, res) => handler(req, res));
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${server.address().port}`;

let failed = false;
for (const path of ['/api/health', '/api/todos']) {
  const res = await fetch(base + path, { signal: AbortSignal.timeout(20000) });
  console.log(res.status, path);
  failed ||= res.status !== 200;
}
// El pool de Postgres mantiene vivo el proceso; la espera evita un assert de libuv en Windows.
setTimeout(() => process.exit(failed ? 1 : 0), 500);
