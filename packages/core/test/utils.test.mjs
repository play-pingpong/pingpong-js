// Cookies, variables, JSONPath, checks and load tests.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AssertionEngine, CookieJar, JSONPath, LoadTester, VariableResolver } from '../dist/index.js';

/** What a request to `to` gets after `from` sent these headers */
const cookies = (headers, to, from = 'https://example.com/') => {
  const jar = new CookieJar();
  for (const header of [headers].flat()) jar.setCookieFromHeader(header, from);
  return jar.getCookieHeader(to);
};

test('a cookie only goes to the servers it is for', () => {
  const domain = 'a=1; Domain=.example.com';
  assert.equal(cookies(domain, 'https://example.com/'), 'a=1');
  assert.equal(cookies(domain, 'https://api.example.com/'), 'a=1');
  assert.equal(cookies('a=1; Domain=Example.com', 'https://api.example.com/'), 'a=1');
  assert.equal(cookies(domain, 'https://evilexample.com/'), '');
  assert.equal(cookies(domain, 'https://example.com.evil.test/'), '');
  assert.equal(cookies('a=1', 'https://api.example.com/'), '', 'without a domain it is only for that host');
  assert.equal(cookies('a=1; Domain=0.0.1', 'http://10.0.0.1/', 'http://10.0.0.1/'), '', 'addresses have no subdomains');
});

test('a server can only set cookies for itself', () => {
  assert.equal(cookies('a=1; Domain=bank.test', 'https://bank.test/', 'https://evil.test/'), '');
  assert.equal(cookies('a=1; Domain=api.example.com', 'https://api.example.com/'), '');
  assert.equal(cookies('a=1; Domain=com', 'https://other.com/'), '');
  assert.equal(cookies('a=1; Domain=example.com', 'https://example.com/', 'https://api.example.com/'), 'a=1');
  assert.equal(cookies('a=1; Domain=localhost', 'http://localhost/', 'http://localhost:3000/'), 'a=1');
});

test('a cookie keeps its value, path and end', () => {
  assert.equal(cookies('token=YWJjZA==; Path=/', 'https://example.com/'), 'token=YWJjZA==');
  assert.equal(cookies('a=1; Path=/admin', 'https://example.com/admin/x'), 'a=1');
  assert.equal(cookies('a=1; Path=/admin', 'https://example.com/administrator'), '');
  assert.equal(cookies('a=1', 'https://example.com/other', 'https://example.com/app/login'), '');
  assert.equal(cookies(['a=1', 'a=; Max-Age=0'], 'https://example.com/'), '');
  assert.equal(cookies(['a=1', 'a=; Expires=Thu, 01 Jan 1970 00:00:00 GMT'], 'https://example.com/'), '');
  assert.equal(cookies('a=1; Max-Age=60; Expires=Thu, 01 Jan 1970 00:00:00 GMT', 'https://example.com/'), 'a=1');
  assert.equal(cookies(['a=1; Path=/', 'a=2; Path=/admin'], 'https://example.com/admin'), 'a=2; a=1', 'the longest path comes first');
  assert.equal(cookies('a=1; Secure', 'http://example.com/'), '');
  assert.equal(cookies(['nonsense', '=1', 'a=1; Expires=soon'], 'https://example.com/'), 'a=1');
});

test('cookies can be saved, also those of older versions', () => {
  const jar = new CookieJar();
  jar.setCookieFromHeader('a=1; Max-Age=60', 'https://example.com/');
  jar.setCookieFromHeader('b=2; Domain=example.com', 'https://example.com/');
  const copy = new CookieJar();
  copy.fromJSON(JSON.parse(JSON.stringify(jar.toJSON())));
  assert.deepEqual([copy.getCookieHeader('https://example.com/'), copy.getCookieHeader('https://api.example.com/')], ['a=1; b=2', 'b=2']);
  copy.fromJSON({ '.old.test': [{ name: 'c', value: '3', domain: '.old.test' }], 'host.test': [{ name: 'd', value: '4' }] });
  assert.deepEqual([copy.getCookieHeader('https://api.old.test/'), copy.getCookieHeader('https://host.test/'), copy.getCookieHeader('https://a.host.test/')], ['c=3', 'd=4', '']);
  copy.clearDomain('.old.test');
  assert.deepEqual(Object.keys(copy.toJSON()), ['host.test']);
});

test('variables are filled in once, and other text stays', () => {
  const variables = new VariableResolver({ HOST: 'a.test', 'base-url': 'b.test', PASSWORD: 'pa$HOST{{HOST}}' });
  assert.equal(variables.resolve('{{HOST}} {{ HOST }} ${HOST} $HOST {{base-url}}'), 'a.test a.test a.test a.test b.test');
  assert.equal(variables.resolve('{{PASSWORD}}'), 'pa$HOST{{HOST}}');
  assert.equal(variables.resolve('costs $100, query($id: ID!)'), 'costs $100, query($id: ID!)');
  assert.throws(() => variables.resolve('{{base-ulr}}'), /'base-ulr' is not defined/);
  assert.deepEqual(variables.resolveObject({ a: ['$HOST', 1, null] }), { a: ['a.test', 1, null] });
  assert.deepEqual(VariableResolver.extractVariables('{{a-b}} ${c} $d $1 {{a-b}}'), ['a-b', 'c', 'd']);
});

test('JSONPath reads lists, the last item and keys with other characters', () => {
  const data = { users: [{ id: 1, tags: ['a'] }, { id: 2, tags: ['b', 'c'] }, {}], 'first-name': 'J', text: 'abc' };
  const read = (path) => JSONPath.extract(data, path);
  assert.deepEqual([read('$.users[*].id'), read('$.users[*].tags[*]'), read('$.users[-3].id'), read('$.users[9].id')], [[1, 2], ['a', 'b', 'c'], 1, undefined]);
  assert.deepEqual([read('$.first-name'), read("$['first-name']"), read('$.users.length'), read('$.text.length'), read('$.constructor')], ['J', 'J', 3, 3, undefined]);
  assert.deepEqual(JSONPath.extract({ a: [[1, 2], [3]] }, '$.a[*]'), [[1, 2], [3]]);
  assert.throws(() => JSONPath.set(data, '$.users[*].id', 1), /\[\*\]/);
});

test('checks', () => {
  const response = { status: 200, statusText: 'OK', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ count: 10, user: { email: 'j@example.com', 'first-name': 'J' }, tags: ['a'], none: null }), time: 120, size: 1 };
  const passes = (check) => AssertionEngine.runAssertion(response, check).passed;
  for (const check of ['status == 200', 'status >= 200', 'time < 1000', 'header.Content-Type contains "json"', 'header.content-type exists', 'body.count >= 10', 'body.count <= 10', 'body.count > 9', 'body.user.email exists', 'body.user.email contains "@"',
    'body.user.email startsWith "j@"', 'body.user.email endsWith ".com"', 'body.user.first-name == "J"', "body.user['first-name'] == \"J\"", 'body.tags.length == 1', 'body.tags contains "a"', 'body.missing exists false', 'body contains "nothing" exists']) {
    assert.equal(passes(check), !check.includes('nothing'), check);
  }
  for (const check of ['status > 200', 'body.count >= 11', 'body.none exists', 'body.missing exists', 'header.x-none exists', 'body.count ==', 'nonsense']) assert.equal(passes(check), false, check);
  assert.equal(AssertionEngine.runAssertion(response, 'header.Content-Type == "x"').actual, 'application/json');
});

test('a load test keeps its rate, and counts requests without an answer as failed', async () => {
  const run = (phases, executor, more) => new LoadTester({ phases, ...more }).run(executor, { method: 'GET', url: 'https://a.test' });
  const answer = async () => ({ status: 200, statusText: 'OK', headers: {}, body: '', time: 1, size: 10 });
  const [steady, ramp, down, limited] = await Promise.all([
    run([{ duration: 1, arrivalRate: 300 }], answer),
    run([{ duration: 1, arrivalRate: 20, rampTo: 60 }], answer),
    run([{ duration: 0.2, arrivalRate: 20 }], async () => ({ ...(await answer()), status: 0, statusText: 'Error', error: new Error('connect ECONNREFUSED') })),
    run([{ duration: 0.5, arrivalRate: 40 }], () => new Promise((resolve) => setTimeout(async () => resolve(await answer()), 200)), { maxVusers: 2 }),
  ]);
  assert.deepEqual([steady.metrics.requests.total, ramp.metrics.requests.total], [300, 40]);
  assert.deepEqual(down.metrics.requests, { total: 4, completed: 0, failed: 4, errors: { 'connect ECONNREFUSED': 4 } });
  assert.equal(down.metrics.latency.min, 0);
  assert.equal(limited.metrics.virtualUsers.max, 2);
});
