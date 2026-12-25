// Runs the service worker of the web app with a pretend browser around it.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const SCOPE = 'https://www.playpingpong.app/table/';
const at = (path) => new URL(path, SCOPE).href;
const on = {};
let vite, kept, isOnline;

before(async () => {
  globalThis.__FILES__ = ['./', './assets/app-2.js'];
  globalThis.self = { location: { href: at('service-worker.js') }, registration: { scope: SCOPE }, addEventListener: (name, listener) => { on[name] = listener; } };
  const match = async (request) => kept.get(request.url ?? at(request));
  globalThis.caches = { match, open: async () => ({ match, addAll: async (files) => files.forEach((file) => kept.set(at(file), `new ${file}`)), keys: async () => [...kept.keys()].map((url) => ({ url })), delete: async ({ url }) => kept.delete(url) }) };
  globalThis.fetch = async ({ url }) => { if (!isOnline) throw new TypeError('offline'); return `from the server: ${url}`; };
  vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  await vite.ssrLoadModule('/pwa-service-worker.ts');
});
after(() => vite.close());
beforeEach(() => { isOnline = true; kept = new Map([[SCOPE, 'old ./'], [at('assets/app-1.js'), 'old app']]); });

const run = async (name) => { let work; on[name]({ waitUntil: (promise) => { work = promise; } }); await work; };
/** What the service worker answers, or undefined when it leaves the request to the browser */
const ask = async (url, { method = 'GET', mode = 'cors' } = {}) => { let answer; on.fetch({ request: { url, method, mode }, respondWith: (promise) => { answer = promise; } }); return answer; };

test('requests people send are left alone', async () => {
  for (const url of ['https://api.example.com/users', 'https://www.playpingpong.app/downloads', 'https://www.playpingpong.app/tables']) assert.equal(await ask(url), undefined, url);
  assert.equal(await ask(at('x'), { method: 'POST' }), undefined);
});

test('a new version is there right away, and the old one stays complete until it is closed', async () => {
  await run('install');
  assert.equal(await ask(SCOPE, { mode: 'navigate' }), `from the server: ${SCOPE}`);
  assert.equal(await ask(at('assets/app-1.js')), 'old app');
  await run('activate');
  assert.deepEqual([...kept.keys()], [SCOPE, at('assets/app-2.js')]);
});

test('the app starts without a connection', async () => {
  await run('install');
  isOnline = false;
  assert.equal(await ask(at('?open=1'), { mode: 'navigate' }), 'new ./');
  assert.equal(await ask(at('assets/app-2.js')), 'new ./assets/app-2.js');
});
