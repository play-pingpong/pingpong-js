// Runs the client against a real server on this computer, which notes what arrives.
import assert from 'node:assert/strict';
import { getEventListeners } from 'node:events';
import { createServer } from 'node:http';
import { connect } from 'node:net';
import { after, before, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import * as main from '../dist/index.js';
import * as node from '../dist/node.js';

const { HttpClient, buildURL, createResponse, joinURL } = main;
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0x00, 0xfe]);
const NOBODY = 'http://127.0.0.1:1/';
const seen = [];
let base, other;

async function answer(request, response) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  const { pathname, searchParams } = new URL(request.url, 'http://x');
  const names = request.rawHeaders.filter((_, i) => i % 2 === 0).map((name) => name.toLowerCase());
  seen.push({ method: request.method, url: request.url, headers: request.headers, names, body: Buffer.concat(chunks) });
  const json = (status, data, headers) => response.writeHead(status, { 'content-type': 'application/json', ...headers }).end(JSON.stringify(data));
  if (pathname === '/redirect') return response.writeHead(Number(searchParams.get('status') ?? 302), { location: searchParams.get('to') ?? '/end' }).end();
  if (pathname === '/slow') return void setTimeout(() => json(200, {}), 1500);
  if (pathname === '/drip') {
    response.writeHead(200);
    const timer = setInterval(() => response.write('x'), 50);
    return void response.on('close', () => clearInterval(timer));
  }
  if (pathname.startsWith('/status/')) return json(Number(pathname.slice(8)), { error: pathname });
  if (pathname === '/png') return response.writeHead(200, { 'content-type': 'image/png' }).end(PNG);
  if (pathname === '/gzip') return response.writeHead(200, { 'content-encoding': 'gzip' }).end(gzipSync('{"zipped":true}'));
  if (pathname === '/cookies') return response.writeHead(200, { 'set-cookie': ['a=1; Expires=Wed, 09 Jun 2027 10:18:14 GMT', 'b=2'] }).end();
  if (pathname === '/empty') return response.writeHead(204).end();
  json(200, { path: request.url });
}
const servers = [createServer(answer), createServer(answer)];
before(async () => {
  [base, other] = await Promise.all(servers.map((server) => new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`)))));
});
after(() => servers.forEach((server) => { server.closeAllConnections(); server.close(); }));

const last = (url) => seen.findLast?.((request) => request.url === url) ?? [...seen].reverse().find((request) => request.url === url);
const count = (url) => seen.filter((request) => request.url === url).length;
const timed = async (work) => { const start = Date.now(); const result = await work(); return [result, Date.now() - start]; };

test('the entries have the same exports, and the main one never needs Node', async () => {
  assert.deepEqual(Object.keys(node).filter((name) => !(name in main)), ['proxyFetch']);
  assert.deepEqual(Object.keys(main).filter((name) => !(name in node)), []);
  for (const name of ['withAuth', 'withLogging', 'withMetrics', 'getStatusText', 'pingpong', 'default']) assert.ok(name in main, name);
});

test('a response has the data and its helpers', async () => {
  const response = await main.default.get(`${base}/a?b=1`);
  assert.deepEqual([response.status, response.statusText, response.data, response.json(), response.ok(), response.isError()], [200, 'OK', { path: '/a?b=1' }, { path: '/a?b=1' }, true, false]);
  assert.equal(response.header('CONTENT-TYPE'), 'application/json');
  assert.deepEqual([response.request.method, response.request.url], ['GET', `${base}/a?b=1`]);
  assert.equal((await main.default.get(`${base}/a`, { json: false })).data, null);
  const empty = await main.default.get(`${base}/empty`);
  assert.deepEqual([empty.data, empty.body, empty.size], [null, '', 0]);
  assert.throws(() => empty.json(), /parse JSON/);
});

test('addresses', async () => {
  assert.equal(joinURL('https://a.test/v1', '/users'), 'https://a.test/v1/users');
  assert.equal(joinURL('https://a.test/v1/', 'users'), 'https://a.test/v1/users');
  assert.equal(joinURL('https://a.test/v1', '?a=1'), 'https://a.test/v1?a=1');
  assert.equal(joinURL('/api', '/users'), '/api/users');
  for (const url of ['http://b.test/x', 'HTTPS://b.test', '//b.test/x']) assert.equal(joinURL('https://a.test/v1', url), url);
  assert.equal(buildURL('/a?x=1#top', { b: [1, 2], c: null, d: 'ü&' }), '/a?x=1&b=1&b=2&d=%C3%BC%26#top');
  const client = new HttpClient({ baseURL: `${base}/v1`, params: { key: 1, page: 1 } });
  assert.equal((await client.get('/items', { params: { page: 2 } })).data.path, '/v1/items?key=1&page=2');
  assert.equal((await client.get('http-guide')).data.path, '/v1/http-guide?key=1&page=1');
});

test('options win over the client, also timeouts and headers in another case', async () => {
  const client = new HttpClient({ baseURL: base, timeout: 60_000, headers: { 'X-Name': 'client', 'X-Client': '1' } });
  const [late] = await timed(() => client.get('/slow', { timeout: 100 }));
  assert.equal(late.statusText, 'Timeout');
  await client.get('/headers', { headers: { 'x-name': 'request', 'x-gone': undefined } });
  assert.deepEqual([last('/headers').headers['x-name'], last('/headers').headers['x-client'], 'x-gone' in last('/headers').headers], ['request', '1', false]);
  const child = client.create({ headers: { 'x-child': '1' } });
  await child.get('/child');
  assert.deepEqual([last('/child').headers['x-client'], last('/child').headers['x-child']], ['1', '1']);
});

test('objects are sent as JSON, and forms, files and bytes as they are', async () => {
  const client = new HttpClient({ baseURL: base, headers: { 'content-type': 'application/json' } });
  const post = async (path, data, options) => { await client.post(path, data, options); return last(path); };
  assert.equal((await post('/json', { a: 1 })).body.toString(), '{"a":1}');
  assert.equal((await post('/null', null)).body.toString(), 'null');
  const form = new FormData();
  form.set('file', new Blob(['hello']), 'a.txt');
  const sent = await post('/form', form);
  assert.match(sent.headers['content-type'], /^multipart\/form-data; boundary=/);
  assert.match(sent.body.toString(), /filename="a.txt"[^]*hello/);
  const plain = new HttpClient({ baseURL: base });
  await plain.post('/params', new URLSearchParams({ a: 'b c' }));
  assert.deepEqual([last('/params').body.toString(), last('/params').headers['content-type']], ['a=b+c', 'application/x-www-form-urlencoded;charset=UTF-8']);
  await plain.put('/bytes', new Uint8Array(PNG));
  assert.deepEqual([last('/bytes').body, last('/bytes').headers['content-type']], [PNG, undefined]);
  await plain.patch('/blob', new Blob(['x'], { type: 'text/csv' }));
  assert.deepEqual([last('/blob').body.toString(), last('/blob').headers['content-type']], ['x', 'text/csv']);
  await plain.post('/stream', new ReadableStream({ start: (controller) => { controller.enqueue(new TextEncoder().encode('hi')); controller.close(); } }));
  assert.equal(last('/stream').body.toString(), 'hi');
  await plain.post('/nothing');
  assert.equal(last('/nothing').headers['content-type'], undefined);
  await plain.post('/own', 'a=1', { headers: { 'content-type': 'application/x-www-form-urlencoded' } });
  assert.deepEqual([last('/own').headers['content-type'], last('/own').names.filter((name) => name === 'content-type').length], ['application/x-www-form-urlencoded', 1]);
});

test('files keep their bytes, and packed answers are unpacked', async () => {
  const image = await main.default.get(`${base}/png`);
  assert.deepEqual([Buffer.from(image.bytes()), image.size], [PNG, PNG.length]);
  assert.deepEqual((await main.default.get(`${base}/gzip`)).data, { zipped: true });
  assert.deepEqual((await main.default.get(`${base}/cookies`)).header('set-cookie'), ['a=1; Expires=Wed, 09 Jun 2027 10:18:14 GMT', 'b=2']);
});

test('redirects', async () => {
  const client = new HttpClient({ baseURL: base, headers: { authorization: 'Bearer secret', 'x-own': '1' } });
  assert.equal((await client.get('/redirect')).data.path, '/end');
  const shown = await client.get('/redirect', { followRedirects: false });
  assert.deepEqual([shown.status, shown.redirected(), shown.header('location')], [302, true, '/end']);
  assert.equal((await client.get('/redirect', { maxRedirects: 1 })).data.path, '/end');
  const many = await client.get('/redirect', { maxRedirects: 0 });
  assert.deepEqual([many.status, many.error.message], [0, 'More than 0 redirects']);
  // With a limit it follows by itself, and has to be as careful as browsers
  await client.get(`/redirect?to=${other}/elsewhere`, { maxRedirects: 3 });
  assert.deepEqual([last('/elsewhere').headers.authorization, last('/elsewhere').headers['x-own']], [undefined, undefined]);
  await client.get('/redirect?to=/same', { maxRedirects: 3 });
  assert.equal(last('/same').headers.authorization, 'Bearer secret');
  await client.post('/redirect?to=/after-post', { a: 1 }, { maxRedirects: 3 });
  assert.deepEqual([last('/after-post').method, last('/after-post').body.length, last('/after-post').headers['content-type']], ['GET', 0, undefined]);
  await client.post('/redirect?status=307&to=/after-307', { a: 1 }, { maxRedirects: 3 });
  assert.deepEqual([last('/after-307').method, last('/after-307').body.toString()], ['POST', '{"a":1}']);
});

test('a timeout counts for the whole answer, also with a signal', async () => {
  const client = new HttpClient({ baseURL: base, timeout: 150 });
  for (const work of [() => client.get('/slow'), () => client.get('/drip'), () => client.get('/slow', { signal: new AbortController().signal })]) {
    const [response, time] = await timed(work);
    assert.deepEqual([response.status, response.statusText, response.error.message, response.isError()], [0, 'Timeout', 'No answer within 150 ms', true]);
    assert.ok(time < 1000, `${time} ms`);
  }
});

test('a request can be cancelled at any time', async () => {
  const client = new HttpClient({ baseURL: base });
  let aborts = 0, errors = 0;
  client.onAbort(() => { aborts++; });
  client.onError(() => { errors++; });
  const cancelAfter = (ms) => { const controller = new AbortController(); setTimeout(() => controller.abort(), ms); return controller.signal; };
  assert.equal((await client.get('/slow', { signal: cancelAfter(50) })).statusText, 'Cancelled');
  const [response, time] = await timed(() => client.get('/status/500?cancel', { signal: cancelAfter(100), retries: 3, retryDelay: 5000 }));
  assert.deepEqual([response.statusText, time < 1000, count('/status/500?cancel')], ['Cancelled', true, 1]);
  assert.equal((await client.get('/never', { signal: AbortSignal.abort() })).statusText, 'Cancelled');
  assert.deepEqual([aborts, errors, count('/never')], [3, 0, 0]);
});

test('retries', async () => {
  const client = new HttpClient({ baseURL: base, retries: 2, retryDelay: 5 });
  const retries = [];
  client.onRetry((attempt, request, response) => { retries.push([attempt, response.status]); });
  assert.equal((await client.get('/status/503?a')).status, 503);
  assert.deepEqual([count('/status/503?a'), retries], [3, [[1, 503], [2, 503]]]);
  await client.get('/status/404?a');
  await client.get('/status/404?b', { retryCondition: ({ status }) => status === 404 });
  await client.get('/status/503?b', { retries: 0 });
  await client.create({ validateStatus: (status) => status < 400 }).get('/status/404?c');
  await client.create({ retryCondition: () => false }).send({ method: 'GET', url: '/status/404?d', validateStatus: (status) => status < 400 });
  assert.deepEqual(['404?a', '404?b', '503?b', '404?c', '404?d'].map((path) => count(`/status/${path}`)), [1, 3, 1, 3, 3]);
});

test('no answer is a response with status 0 that says why, and onError hears it once', async () => {
  const client = new HttpClient({ retries: 1, retryDelay: 5 });
  const errors = [];
  client.onError((error, request) => { errors.push([error.message, request.url]); });
  const response = await client.get(NOBODY);
  assert.deepEqual([response.status, response.statusText, response.data, response.isError(), response.ok()], [0, 'Error', null, true, false]);
  assert.match(response.error.message, /ECONNREFUSED|bad port/);
  assert.deepEqual(errors, [[response.error.message, NOBODY]]);
  assert.throws(() => response.json(), /Request failed/);
  assert.equal((await client.get('no address')).status, 0);
  client.off('error');
  client.onError(() => { errors.push('again'); });
  client.onResponse(() => { throw new Error('from a listener'); });
  await assert.rejects(client.get(`${base}/a`), /from a listener/);
  assert.equal(errors.pop(), 'again');
});

test('listeners change requests and responses, for streams too, and can be removed', async () => {
  const client = new HttpClient({ baseURL: base });
  const remove = client.onRequest(main.withAuth(async () => 'token'));
  client.onRequest((request) => { request.headers = { ...request.headers, 'x-second': '1' }; });
  client.onResponse(main.withTransform((data) => ({ ...data, extra: true })));
  const response = await client.get('/listen');
  assert.deepEqual([last('/listen').headers.authorization, last('/listen').headers['x-second'], response.data.extra, response.ok()], ['Bearer token', '1', true, true]);
  await (await client.getStream('/listen-stream')).stream.cancel();
  assert.equal(last('/listen-stream').headers.authorization, 'Bearer token');
  remove();
  await client.get('/removed');
  assert.deepEqual([last('/removed').headers.authorization, client.listenerCount('request')], [undefined, 1]);
  client.off();
  assert.equal(client.listenerCount('response'), 0);
});

test('middleware can answer, change and repeat, from the outside to the inside', async () => {
  const client = new HttpClient({ baseURL: base });
  const order = [];
  const remove = client.use(async (request, next) => { order.push('a in'); const response = await next(request); order.push('a out'); return response; });
  client.use((request, next) => { order.push('b'); return next({ ...request, headers: { 'x-from': 'b' } }); });
  await client.get('/middleware');
  assert.deepEqual([order, last('/middleware').headers['x-from']], [['a in', 'b', 'a out'], 'b']);
  remove();
  client.use((request) => createResponse({ status: 200, statusText: 'OK', bytes: new TextEncoder().encode('{"own":1}') }, request));
  assert.deepEqual([(await client.get('/own-answer')).data, count('/own-answer'), order.length], [{ own: 1 }, 0, 4]);
});

test('streams', async () => {
  const client = new HttpClient({ baseURL: base });
  const { status, headers, stream } = await client.getStream('/drip', { timeout: 1000 });
  const reader = stream.getReader();
  assert.deepEqual([status, typeof headers.date, new TextDecoder().decode((await reader.read()).value)[0]], [200, 'string', 'x']);
  await reader.cancel();
  const controller = new AbortController();
  const cancelled = (await client.getStream('/drip', { signal: controller.signal })).stream.getReader();
  await cancelled.read();
  controller.abort();
  await assert.rejects((async () => { while (!(await cancelled.read()).done); })());
  await assert.rejects(client.getStream(NOBODY), /fetch failed/);
  assert.equal((await (await client.getStream('/empty')).stream.getReader().read()).done, true);
});

test('plugins', async () => {
  const client = new HttpClient({ baseURL: base });
  const metrics = [], lines = [];
  client.onRequest(main.withBasicAuth('jürgen', 'pass'));
  client.onRequest(main.withApiKey(() => 'key'));
  client.onResponse(main.withMetrics((metric) => { metrics.push(metric); }));
  client.onResponse(main.withResponseLogging({ logger: (line) => { lines.push(line); } }));
  await client.get('/plugins');
  assert.equal(Buffer.from(last('/plugins').headers.authorization.slice(6), 'base64').toString(), 'jürgen:pass');
  assert.equal(last('/plugins').headers['x-api-key'], 'key');
  assert.deepEqual([metrics[0].url, metrics[0].method, metrics[0].success], [`${base}/plugins`, 'GET', true]);
  assert.match(lines[0], /✓ 200 OK/);
  client.onResponse(main.withThrowOnStatus([500]));
  await assert.rejects(client.get('/status/500'), /status 500/);
});

test('a proxy is a fetch of its own, also for forms', async () => {
  assert.throws(() => new HttpClient({ proxy: 'http://proxy:8080' }), /proxyFetch/);
  await assert.rejects(new HttpClient().get(base, { proxy: 'http://proxy:8080' }), /proxyFetch/);
  let used = 0;
  const proxy = createServer().on('connect', (request, socket) => {
    used++;
    const [host, port] = request.url.split(':');
    const target = connect(port, host, () => { socket.write('HTTP/1.1 200 OK\r\n\r\n'); target.pipe(socket).pipe(target); });
    target.on('error', () => socket.destroy());
    socket.on('error', () => target.destroy());
  });
  await new Promise((resolve) => proxy.listen(0, '127.0.0.1', resolve));
  const client = new HttpClient({ baseURL: base, fetch: node.proxyFetch(`http://127.0.0.1:${proxy.address().port}`), timeout: 5000 });
  const form = new FormData();
  form.set('a', new Blob(['hello']), 'a.txt');
  const response = await client.post('/proxied', form);
  assert.deepEqual([response.status, used, last('/proxied').headers['content-type'].startsWith('multipart/form-data'), last('/proxied').body.includes('hello') && last('/proxied').body.includes('filename="a.txt"')], [200, 1, true, true]);
  proxy.closeAllConnections();
  proxy.close();
});

test('the built-in fetch can be replaced later, as tests do', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response('{"fake":true}');
  try {
    assert.deepEqual((await main.default.get('https://a.test')).data, { fake: true });
  } finally {
    globalThis.fetch = real;
  }
});

test('retries do not do something twice, and wait no longer than a timer can', async () => {
  let sent = 0;
  const client = new HttpClient({ retries: 2, retryDelay: 1, fetch: async () => { sent++; return new Response('', { status: 503 }); } });
  const times = async (work) => { sent = 0; await work(); return sent; };
  assert.equal(await times(() => client.post('http://a.test', {})), 1);
  assert.equal(await times(() => client.patch('http://a.test', {})), 1);
  assert.equal(await times(() => client.post('http://a.test', {}, { validateStatus: () => false })), 1);
  assert.equal(await times(() => client.post('http://a.test', {}, { retryCondition: () => true })), 3);
  assert.equal(await times(() => client.put('http://a.test', {})), 3);
  const stream = () => new ReadableStream({ start: (controller) => { controller.close(); } });
  assert.equal(await times(() => client.send({ method: 'PUT', url: 'http://a.test', body: stream() }, { retryCondition: () => true })), 1);
});

test('the server says when to retry, within the limit', async (t) => {
  const delays = [];
  const real = globalThis.setTimeout;
  t.mock.method(globalThis, 'setTimeout', (work, ms) => { delays.push(ms); return real(work, 0); });
  const run = async (after, options) => {
    delays.length = 0;
    let sent = 0;
    await new HttpClient({ retries: 2, fetch: async () => { sent++; return new Response('', { status: 429, headers: after ? { 'retry-after': after } : {} }); }, ...options }).get('http://a.test');
    return [sent, ...delays];
  };
  assert.deepEqual(await run('2'), [3, 2000, 2000]);
  assert.deepEqual(await run('31'), [1]);
  assert.deepEqual(await run('-1'), [3, 1000, 2000]);
  assert.deepEqual(await run(undefined, { retryDelay: 20_000 }), [3, 20_000, 30_000]);
  assert.deepEqual(await run(undefined, { retryDelay: 1e12 }), [3, 2 ** 31 - 1, 2 ** 31 - 1]);
});

test('what belongs to the server of baseURL goes nowhere else', async () => {
  const client = new HttpClient({ baseURL: base, params: { key: 'K' }, headers: { Authorization: 'Bearer T', 'X-API-Key': 'K', Cookie: 'c=1' } });
  await client.get(`${other}/foreign`, { headers: { 'x-mine': '1' } });
  const { headers } = last('/foreign');
  assert.deepEqual([headers.authorization, headers['x-api-key'], headers.cookie, headers['x-mine']], [undefined, undefined, undefined, '1']);
  await client.get(`${base}/home`);
  assert.equal(last('/home?key=K').headers.authorization, 'Bearer T');
  let got;
  const fake = new HttpClient({ baseURL: 'https://api.test', headers: { authorization: 'T' }, credentials: 'include', fetch: async (url, init) => { got = [url, init.headers.get('authorization'), init.credentials]; return new Response(); } });
  await fake.get('//evil.test/p');
  assert.deepEqual(got, ['//evil.test/p', null, undefined]);
});

test('a redirect to another server takes no keys along', async () => {
  const client = new HttpClient({ baseURL: base, headers: { authorization: 'Bearer T', 'x-api-key': 'K', 'accept-language': 'de' } });
  await client.post(`/redirect?status=307&to=${other}/moved`, { card: 1 });
  const { headers } = last('/moved');
  assert.deepEqual([headers.authorization, headers['x-api-key'], headers['accept-language'], headers['content-type']], [undefined, undefined, 'de', 'application/json']);
});

test('errors do not show tokens and passwords', async () => {
  const bad = await main.default.get(NOBODY, { headers: { authorization: 'Bearer sk_live_AAA\nBBB' } });
  const address = await main.default.get('http://admin:hunter2@127.0.0.1:1/');
  for (const { status, error, body } of [bad, address]) {
    assert.equal(status, 0);
    assert.doesNotMatch(`${error.message} ${body} ${error.cause?.message} ${error.cause?.input}`, /sk_live|hunter2/);
  }
  assert.match(bad.error.message, /Invalid header "authorization"/);
  await assert.rejects(main.default.getStream('http://admin:hunter2@127.0.0.1:1/'), (error) => !/hunter2/.test(`${error.stack} ${error.cause?.stack}`));
});

test('streams let go of their signal', async () => {
  const controller = new AbortController();
  const get = () => main.default.getStream(`${base}/s`, { signal: controller.signal });
  assert.equal(await new Response((await get()).stream).text(), '{"path":"/s"}');
  await (await get()).stream.cancel();
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0);
  const open = await get();
  assert.equal(getEventListeners(controller.signal, 'abort').length, 1);
  await open.stream.cancel();
});

test('a query string has only what is in it', () => {
  const parsed = main.parseQueryString('?constructor=1&toString=2&toString=3&__proto__=4');
  assert.deepEqual(Object.entries(parsed), [['constructor', '1'], ['toString', ['2', '3']], ['__proto__', '4']]);
});
