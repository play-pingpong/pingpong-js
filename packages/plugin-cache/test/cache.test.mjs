import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HttpClient } from '@pingpong-js/fetch';
import { createCache, withDedupe } from '../dist/index.js';

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Enough of a browser's localStorage. `room` is how many characters fit in. */
class PretendStorage {
  items = new Map();
  room = Infinity;
  get length() { return this.items.size; }
  key(i) { return [...this.items.keys()][i] ?? null; }
  getItem(key) { return this.items.get(key) ?? null; }
  removeItem(key) { this.items.delete(key); }
  setItem(key, value) {
    if ([...this.items].reduce((sum, [name, text]) => sum + (name === key ? 0 : text.length), value.length) > this.room) throw new Error('QuotaExceededError');
    this.items.set(key, value);
  }
}
const newStorage = () => Object.defineProperty(globalThis, 'localStorage', { value: new PretendStorage(), configurable: true }).localStorage;
newStorage();

/** A client with a cache and a server that notes what it is asked, and says how often */
function setup(options, { reply = (count, url) => new Response(JSON.stringify({ count, url })), ...client } = {}) {
  const asked = [];
  const cache = createCache(options);
  const http = new HttpClient({ baseURL: 'https://a.test/v1', ...client, fetch: async (url, init) => { asked.push(`${init.method} ${url}`); return reply(asked.length, url, init); } });
  http.use(cache.middleware);
  return { cache, http, asked };
}

for (const storage of ['memory', 'localStorage', 'indexeddb']) {
  test(`${storage}: the second request gets the kept answer, with its bytes`, async () => {
    const PNG = new Uint8Array([0x89, 0x50, 0xff, 0x00]);
    const { http, cache, asked } = setup({ storage, name: `test-${storage}` }, { reply: (count, url) => (url.endsWith('png') ? new Response(PNG, { headers: { 'content-type': 'image/png', 'set-cookie': 'a=1' } }) : new Response(JSON.stringify({ count }))) });
    const [first, second] = [await http.get('/a'), await http.get('/a')];
    assert.deepEqual([first.data, second.data, second.ok(), second.request.url, asked.length], [{ count: 1 }, { count: 1 }, true, 'https://a.test/v1/a', 1]);
    second.data.count = 'changed';
    assert.equal((await http.get('/a')).data.count, 1, 'a change to one answer is not in the next one');
    await http.get('/x.png');
    const image = await http.get('/x.png');
    assert.deepEqual([[...image.bytes()], image.header('content-type'), asked.length], [[...PNG], 'image/png', 2]);
    assert.deepEqual(await cache.getStats(), { hits: 3, misses: 2, entries: 2, size: 11 + 4 });
    assert.equal(cache.getHitRate(), 0.6);
    await cache.clear();
    await http.get('/a');
    assert.equal(asked.length, 3);
  });
}

test('answers of parallel requests stay apart', async () => {
  const { http, cache } = setup({}, { reply: async (_, url) => { await wait(url.endsWith('1') ? 30 : 5); return new Response(JSON.stringify(url)); } });
  await Promise.all(['/1', '/2'].map((path) => http.get(path)));
  assert.deepEqual([(await cache.get('/v1/1')).data, (await cache.get('https://a.test/v1/2')).data], ['https://a.test/v1/1', 'https://a.test/v1/2']);
});

test('people and languages get their own answers, and tokens are not in the storage', async () => {
  const storage = newStorage();
  const { http, asked } = setup({ storage: 'localStorage' }, { reply: (_, __, { headers }) => new Response(JSON.stringify(headers.get('authorization'))) });
  const as = async (token) => (await http.get('/me', { headers: { Authorization: token } })).data;
  assert.deepEqual([await as('Bearer ann'), await as('Bearer bob'), await as('Bearer ann'), asked.length], ['Bearer ann', 'Bearer bob', 'Bearer ann', 2]);
  assert.ok(![...storage.items.keys()].join().includes('ann'));
  await http.get('/me', { headers: { 'accept-language': 'de' } });
  assert.equal(asked.length, 3);
});

test('only good answers to the right requests are kept', async () => {
  const statuses = { '/404': 404, '/206': 206 };
  const { http, asked } = setup({ exclude: [/auth/g] }, { reply: (_, url) => new Response('{}', { status: statuses[url.slice(17)] ?? 200, headers: url.endsWith('vary') ? { vary: 'X-Tenant' } : { vary: 'Accept-Encoding, Origin' } }) });
  for (const path of ['/404', '/206', '/auth', '/vary']) for (let i = 0; i < 2; i++) await http.get(path);
  for (let i = 0; i < 2; i++) await http.post('/post', {});
  assert.equal(asked.length, 10);
  await http.get('/post');
  assert.equal(asked.length, 11, 'the answer of a POST is not the one of a GET');
  const only = setup({ include: [/users/g], methods: ['POST'] });
  for (const body of [{ a: 1 }, { a: 1 }, { a: 2 }, new Uint8Array(1), new Uint8Array(1)]) await only.http.post('/users', body);
  assert.equal(only.asked.length, 4, 'a different body is a different question, and bytes are not compared');
});

test('entries end, by the ttl or as the server says', async () => {
  const short = setup({ ttl: 30 });
  await short.http.get('/a');
  await wait(40);
  assert.equal((await short.http.get('/a')).data.count, 2);
  const never = setup({ ttl: 0 });
  assert.deepEqual([(await never.http.get('/a')).data.count, (await never.http.get('/a')).data.count], [1, 2]);
  const rules = { '/no-store': 'no-store', '/none': 'max-age=0', '/long': 'public, max-age=60' };
  const polite = setup({ ttl: 1, respectCacheControl: true }, { reply: (count, url) => new Response(JSON.stringify({ count }), { headers: { 'cache-control': rules[url.slice(17)] } }) });
  for (const path of ['/no-store', '/none', '/long']) { await polite.http.get(path); await wait(5); await polite.http.get(path); }
  assert.equal(polite.asked.length, 5);
});

test('an old answer comes right away, and a new one is fetched once behind it', async () => {
  const { http, asked } = setup({ ttl: 20, staleWhileRevalidate: true }, { reply: async (count) => { await wait(20); return new Response(JSON.stringify({ count })); } });
  await http.get('/a');
  await wait(30);
  const old = await Promise.all([http.get('/a'), http.get('/a')]);
  assert.deepEqual([old.map(({ data }) => data.count), asked.length], [[1, 1], 2]);
  await wait(30);
  assert.equal((await http.get('/a')).data.count, 2);
});

test('entries can be put in, forgotten and are limited', async () => {
  const { http, cache, asked } = setup({ maxEntries: 2 });
  await cache.set('https://a.test/v1/own', { own: true });
  assert.deepEqual([(await http.get('/own')).data, asked.length], [{ own: true }, 0]);
  for (const path of ['/1', '/2']) { await wait(2); await http.get(path); }
  assert.deepEqual([await cache.get('/v1/own'), (await cache.getStats()).entries], [null, 2]);
  await cache.invalidate('/v1/1');
  assert.deepEqual([await cache.get('/v1/1'), (await cache.get('/v1/2')).data.count], [null, 2]);
  await cache.invalidatePattern(/v1/g);
  assert.equal((await cache.getStats()).entries, 0);
});

for (const storage of ['localStorage', 'indexeddb']) {
  test(`${storage}: a new answer replaces the oldest, without reading what the others say`, async (t) => {
    const { http, cache } = setup({ storage, name: `age-${storage}`, maxEntries: 3 }, { reply: () => new Response('1', { headers: { cachedat: '5' } }) });
    for (const path of ['/c', '/a', '/b']) { await http.get(path); await wait(2); }
    const reads = [t.mock.method(globalThis, 'atob'), t.mock.method(IDBObjectStore.prototype, 'getAll')];
    await http.get('/d');
    assert.deepEqual(reads.map(({ mock }) => mock.callCount()), [0, 0]);
    assert.equal(await cache.get('/v1/c'), null);
    assert.equal((await cache.getStats()).entries, 3);
  });
}

test('a storage that is full or broken does not stop requests', async (t) => {
  t.mock.method(console, 'warn', () => {});
  const storage = newStorage();
  const { http } = setup({ storage: 'localStorage' });
  storage.room = 250;
  for (const path of ['/1', '/2', '/3']) assert.equal((await http.get(path)).status, 200);
  assert.equal(storage.length, 1, 'it made room for the last one');
  storage.room = 0;
  assert.equal((await http.get('/4')).status, 200);
  storage.getItem = () => { throw new Error('blocked'); };
  assert.equal((await http.get('/5')).status, 200);
});

test('equal requests on their way are sent once, and one can not cancel another', async () => {
  let asked = 0;
  const http = new HttpClient({ fetch: async (url, { signal }) => { asked++; await wait(20); signal.throwIfAborted(); return new Response('{"a":1}'); } });
  http.use(withDedupe());
  const answers = await Promise.all([1, 2, 3].map(() => http.get('https://a.test/')));
  assert.equal(asked, 1);
  answers[0].data.a = 'changed';
  assert.equal(answers[1].data.a, 1);
  await http.get('https://a.test/');
  assert.equal(asked, 2);
  const controller = new AbortController();
  const [cancelled, other] = [http.get('https://a.test/', { signal: controller.signal }), http.get('https://a.test/')];
  controller.abort();
  assert.deepEqual([(await cancelled).statusText, (await other).statusText], ['Cancelled', 'OK']);
});

const who = (_, __, { headers }) => new Response(JSON.stringify([headers.get('x-session-id'), headers.get('authorization')]));

test('every header tells requests apart, also in two spellings', async () => {
  const { http } = setup({}, { reply: who, headers: { authorization: 'Bearer service' } });
  const as = async (headers) => (await http.get('/me', { headers })).data;
  assert.deepEqual([await as({ 'X-Session-Id': 'ann' }), await as({ 'X-Session-Id': 'bob' })], [['ann', 'Bearer service'], ['bob', 'Bearer service']]);
  const send = (name) => http.send({ method: 'GET', url: '/me', headers: { Authorization: `Bearer ${name}` } });
  assert.deepEqual([(await send('ann')).data[1], (await send('bob')).data[1]], ['Bearer ann', 'Bearer bob']);
  // Two spellings that reach the cache as two headers, as after a listener added one
  let name = 'ann';
  const stop = http.onRequest((request) => { request.headers = { ...request.headers, AUTHORIZATION: name }; });
  const first = await as();
  name = 'bob';
  assert.deepEqual([first[1], (await as())[1]], ['ann', 'bob']);
  stop();
  const deduped = new HttpClient({ fetch: async (url, init) => { await wait(10); return who(1, url, init); } });
  deduped.use(withDedupe());
  const both = await Promise.all(['ann', 'bob'].map((id) => deduped.get('https://a.test/', { headers: { 'X-Session-Id': id } })));
  assert.deepEqual(both.map(({ data }) => data[0]), ['ann', 'bob']);
});

test('what middleware behind it adds to say who asks is not shared', async () => {
  for (const make of [() => createCache().middleware, () => withDedupe()]) {
    let token;
    const http = new HttpClient({ fetch: async (url, init) => { await wait(10); return who(1, url, init); } });
    http.use(make());
    http.use((request, next) => next({ ...request, headers: { ...request.headers, authorization: token } }));
    token = 'ann';
    const ann = http.get('https://a.test/');
    await wait(1);
    token = 'bob';
    const bob = http.get('https://a.test/');
    assert.deepEqual([(await ann).data[1], (await bob).data[1]], ['ann', 'bob']);
    token = 'cat';
    assert.equal((await http.get('https://a.test/')).data[1], 'cat');
  }
});

test('nothing private is kept, and no cookie', async () => {
  for (const rule of ['no-store', 'Private, max-age=60', 'private="x"']) {
    const { http, asked } = setup({}, { reply: () => new Response('1', { headers: { 'cache-control': rule } }) });
    await http.get('/a');
    await http.get('/a');
    assert.equal(asked.length, 2, rule);
  }
  const storage = newStorage();
  const { http, asked } = setup({ storage: 'localStorage' }, { reply: () => new Response('1', { headers: { 'set-cookie': 'sid=visitor' } }) });
  assert.deepEqual((await http.get('/a')).headers['set-cookie'], ['sid=visitor']);
  assert.deepEqual([(await http.get('/a')).headers['set-cookie'], asked.length], [undefined, 1]);
  assert.ok(![...storage.items.values()].join().includes('visitor'));
});

test('an old answer goes when the server refuses or forbids to keep, and when it is too old', async () => {
  for (const [status, headers] of [[403, {}], [200, { 'cache-control': 'no-store' }]]) {
    const { http, asked } = setup({ ttl: 10, staleWhileRevalidate: true }, { reply: (count) => new Response(String(count), count === 1 ? {} : { status, headers }) });
    await http.get('/a');
    await wait(20);
    assert.equal((await http.get('/a')).body, '1');
    await wait(5);
    assert.deepEqual([(await http.get('/a')).body, asked.length], ['3', 3]);
  }
  const down = setup({ ttl: 10, staleWhileRevalidate: true, maxStale: 40 }, { reply: (count) => new Response(String(count), { status: count === 1 ? 200 : 503 }) });
  await down.http.get('/a');
  for (let i = 0; i < 2; i++) { await wait(15); assert.equal((await down.http.get('/a')).body, '1', 'a failing server takes nothing away'); }
  await wait(40);
  assert.equal((await down.http.get('/a')).status, 503);
});

test('the limit holds for parallel answers, and kept headers can not be changed', async () => {
  const { http, cache } = setup({ maxEntries: 5 }, { reply: () => new Response('1', { headers: { 'x-a': '1' } }) });
  const [first] = await Promise.all(Array.from({ length: 50 }, (_, i) => http.get(`/${i}`)));
  assert.equal((await cache.getStats()).entries, 5);
  first.headers['x-a'] = 'changed';
  (await http.get('/49')).headers['x-a'] = 'changed';
  assert.equal((await http.get('/49')).headers['x-a'], '1');
});

test('what is put in by its path is found with a baseURL', async () => {
  const { http, cache, asked } = setup({});
  await http.get('/u');
  await cache.set('/v1/u', 'put');
  assert.deepEqual([(await http.get('/u')).data, asked.length], ['put', 1]);
  assert.equal((await http.get('/u', { headers: { authorization: 'x' } })).data.count, 2);
});
