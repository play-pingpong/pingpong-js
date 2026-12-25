// Runs the web app's side of the connection to the extension, with a pretend window and extension.
import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const origin = 'https://www.playpingpong.app';
const listeners = { message: new Set(), focus: new Set() };
/** Answers a message to the extension. Without it there is no extension. */
let answer;
let vite, bridge, asked, direct;
const tick = () => new Promise((resolve) => setTimeout(resolve));

before(async () => {
  globalThis.location = { protocol: 'https:', origin, href: `${origin}/table/` };
  globalThis.window = {
    addEventListener: (name, listener) => listeners[name].add(listener),
    removeEventListener: (name, listener) => listeners[name].delete(listener),
    postMessage: async ({ to, id, message }) => {
      if (to !== 'pingpong-extension' || !answer) return;
      asked.push(message);
      const data = { to: 'pingpong-app', id, answer: await answer(message) };
      // Other pages can post messages too, and those don't count
      for (const listener of [...listeners.message]) listener({ source: {}, origin, data: { ...data, answer: { error: 'from another page' } } });
      for (const listener of [...listeners.message]) listener({ source: window, origin, data });
    },
  };
  globalThis.fetch = async (url) => { direct.push(url); return new Response('from the page'); };
  asked = [];
  answer = async () => ({ version: '1', isAllowed: true });
  vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  bridge = await vite.ssrLoadModule('/utils/bridge.ts');
  await tick();
});
after(() => vite.close());

/** Connects again, with an extension that answers like this */
const extension = async (isAllowed, then) => {
  answer = async () => ({ version: '1', isAllowed });
  for (const listener of listeners.focus) listener();
  await tick();
  answer = then;
  asked = [];
};
beforeEach(() => { asked = []; direct = []; });

test('requests go through the extension, with their bytes', async () => {
  await extension(true, async ({ body }) => ({ isAllowed: true, kind: 'basic', status: 201, headers: [['x-a', '1']], body }));
  const response = await bridge.fetchAnywhere('http://a.test/', { method: 'POST', headers: { 'X-B': '2' }, body: 'grüß' });
  assert.deepEqual([response.status, response.headers.get('x-a'), await response.text()], [201, '1', 'grüß']);
  assert.deepEqual([asked[0].method, asked[0].url, asked[0].headers], ['POST', 'http://a.test/', { 'X-B': '2', 'content-type': 'text/plain;charset=UTF-8' }]);
  assert.deepEqual(direct, []);

  const form = new FormData();
  form.append('file', new File([new Uint8Array([0, 255])], 'a.bin'));
  await bridge.fetchAnywhere('http://a.test/', { method: 'POST', body: form });
  assert.match(asked[1].headers['content-type'], /^multipart\/form-data; boundary=/);
  assert.match(Buffer.from(asked[1].body, 'base64').toString('latin1'), /filename="a.bin"[\s\S]*\r\n\r\n\x00\xff\r\n/);
});

test('answers without a body, and redirects that were not followed', async () => {
  await extension(true, async ({ url }) => ({ isAllowed: true, headers: [], body: '', ...(url.endsWith('204') ? { kind: 'basic', status: 204 } : { kind: 'opaqueredirect', status: 0 }) }));
  assert.equal((await bridge.fetchAnywhere('http://a.test/204')).status, 204);
  assert.equal((await bridge.fetchAnywhere('http://a.test/302', { redirect: 'manual' })).type, 'opaqueredirect');
});

test('without the extension, or before it is allowed, the page sends them itself', async () => {
  await extension(false);
  assert.equal(await (await bridge.fetchAnywhere('http://a.test/1')).text(), 'from the page');
  // Taken back while the page was open
  await extension(true, async () => ({ isAllowed: false }));
  assert.equal(await (await bridge.fetchAnywhere('http://a.test/2')).text(), 'from the page');
  assert.equal(bridge.getExtension().isAllowed, false);
  assert.deepEqual(direct, ['http://a.test/1', 'http://a.test/2']);
});

test('a request that fails or is cancelled ends like with fetch', async () => {
  await extension(true, async () => ({ error: 'Failed to fetch' }));
  await assert.rejects(bridge.fetchAnywhere('http://a.test/'), { name: 'TypeError', message: 'Failed to fetch' });
  await extension(true, ({ type }) => (type === 'send' ? new Promise(() => {}) : {}));
  const controller = new AbortController();
  const sent = bridge.fetchAnywhere('http://a.test/', { signal: controller.signal });
  await tick();
  controller.abort();
  await assert.rejects(sent, { name: 'AbortError' });
  assert.deepEqual(asked.map(({ type }) => type), ['send', 'stop']);
  assert.equal(asked[1].request, asked[0].request);

  await extension(true, async () => ({ isGone: true, error: 'Reload' }));
  await assert.rejects(bridge.fetchAnywhere('http://a.test/'), /Reload/);
  assert.equal(bridge.getExtension(), null);
});

test('servers that browsers protect from web pages are recognised', async () => {
  const { nearbyOf } = await vite.ssrLoadModule('/utils/nearby.ts');
  const places = (list) => list.map((host) => nearbyOf(`http://${host}`)?.place ?? null);
  assert.deepEqual(places(['localhost:3000', 'api.localhost', '127.0.0.1', '[::1]:80']), Array(4).fill('this computer'));
  assert.deepEqual(places(['192.168.1.4', '10.0.0.2:8080', '172.16.0.1', '172.31.9.9', 'printer.local', '[fd00::1]']), Array(6).fill('your network'));
  assert.deepEqual(places(['example.com', '172.32.0.1', '10.example.com', 'localhost.example.com', '8.8.8.8', 'local']), Array(6).fill(null));
  assert.equal(nearbyOf('not an address'), null);
});

test('in Safari each server is allowed by itself', async () => {
  Object.defineProperty(globalThis, 'navigator', { value: { userAgent: 'Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.4 Safari/605.1.15' }, configurable: true });
  listeners.focus.clear();
  answer = async () => ({ version: '1', isAllowed: false });
  const safari = await vite.ssrLoadModule('/utils/bridge.ts?safari');
  await tick();
  const allowed = new Set();
  answer = async ({ type, url }) => {
    if (type === 'allow') allowed.add(new URL(url).host);
    const isHere = allowed.has(new URL(url).host);
    return type === 'allow' ? { isAllowed: false, isAllowedHere: isHere } : { isAllowed: isHere, kind: 'basic', status: 200, headers: [], body: '' };
  };
  assert.equal(safari.isSafari, true);
  await safari.fetchAnywhere('http://a.test:3000/1');
  assert.deepEqual([direct, safari.isAllowedFor('http://a.test:3000')], [['http://a.test:3000/1'], false]);
  assert.equal(await safari.allowExtension('http://a.test:3000'), true);
  await safari.fetchAnywhere('http://a.test:3000/2');
  await safari.fetchAnywhere('http://b.test/');
  assert.deepEqual(direct, ['http://a.test:3000/1', 'http://b.test/']);
  assert.deepEqual([safari.isAllowedFor('http://a.test:3000/x'), safari.isAllowedFor('http://b.test')], [true, false]);
});
