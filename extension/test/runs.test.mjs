import './pretend-browser.mjs';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer as createHttpServer } from 'node:http';
import { createServer } from 'vite';

let vite, api, base, runs, runner, dataFile, checks;
const received = [];
before(async () => {
  vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  runs = await vite.ssrLoadModule('/utils/runs.ts');
  runner = await vite.ssrLoadModule('/utils/collectionRunner.ts');
  dataFile = await vite.ssrLoadModule('/utils/dataFile.ts');
  checks = await vite.ssrLoadModule('/utils/checks.ts');
  api = createHttpServer((request, response) => {
    received.push(request.url);
    const reply = (status, data) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
    if (request.url === '/orders') return reply(422, { error: 'out_of_stock' });
    if (request.url === '/total') return reply(200, { total: 90, note: 'private' });
    return reply(200, { id: 7 });
  });
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${api.address().port}`;
});
after(async () => {
  api.closeAllConnections();
  api.close();
  await vite.close();
});

const save = (name) => ({ type: 'set-variable', phase: 'after-response', selector: { expression: 'res.body.id', method: 'jsonq' }, variable: { name, scope: 'runtime' } });
const request = (name, url, more = {}) => ({ id: name, name, method: 'GET', url: `${base}${url}`, headers: {}, actions: [], ...more });
const shop = () => ({
  id: 'shop', name: 'Shop', requests: [request('Ping', '/ping')], folders: [
    { id: 'o', type: 'folder', name: 'Orders', requests: [
      request('Create order', '/orders', { actions: [save('order_id')], assertions: [{ expression: 'res.status', operator: 'eq', value: '201' }] }),
      request('Get order', '/orders/{{order_id}}'),
      { id: 'r', type: 'folder', name: 'Refunds', requests: [request('Total', '/total', { assertions: [{ expression: 'res.body.total', operator: 'eq', value: '84' }] })] },
    ] },
    { id: 'x', type: 'folder', name: 'Other', requests: [request('Typo', '/{{gone}}')] }],
});
const runOf = async (collection, names, more = {}) => {
  const all = [collection, ...collection.folders, ...collection.folders.flatMap(({ requests }) => requests)].flatMap(({ requests = [] }) => requests).filter(({ url }) => url);
  const chosen = names.map((name) => all.find((item) => item.name === name));
  const results = await new runner.CollectionRunner(collection).runAll(chosen);
  return { id: 'now', at: 1000, environment: 'dev', suite: '', status: 'done', time: 5, items: chosen.map((item, i) => ({ request: item, round: 0, state: 'done', result: results[i] })), ...more };
};

test('a run says in words what went wrong, and what only suffers from it', async () => {
  const collection = shop();
  const run = await runOf(collection, ['Ping', 'Create order', 'Get order', 'Total', 'Typo']);
  const context = runs.contextOf(collection);
  const rows = runs.rowsOf(run, context);
  assert.deepEqual(rows.map(({ folder, outcome, why }) => [folder, outcome, why]), [
    ['', 'passed', undefined],
    ['Orders', 'failed', 'Status is 422, expected 201'],
    ['Orders', 'not sent', 'Create order did not save order_id'],
    ['Orders / Refunds', 'failed', '$.total is 90, expected 84'],
    ['Other', 'failed', 'gone has no value'],
  ]);
  assert.equal(runs.missingValue(run.items[1]), 'order_id was not saved: the response has no id');
  assert.equal(run.items[0].result.sent.headers['user-agent'], undefined);

  const without = await runOf(collection, ['Get order']);
  assert.equal(runs.rowsOf(without, context)[0].why, 'Create order saves order_id, and it isn\'t in this run');
  assert.deepEqual([...context.uses].filter(([, names]) => names.length), [['Get order', ['order_id']]]);

  // What is kept has nothing from the body of a response
  const past = runs.toPast(run, 'shop', rows);
  assert.equal(past.items[3].why, 'Expected that $.total is 84');
  // Without the times, because a request can take 90 ms
  assert.doesNotMatch(JSON.stringify(past, (key, value) => (key === 'time' ? undefined : value)), /90|private|out_of_stock/);
  assert.deepEqual(past.items[2], { id: 'Get order', name: 'Get order', method: 'GET', folder: 'Orders', outcome: 'not sent', why: 'Create order did not save order_id' });
});

test('several rounds become one line for each request in what is kept', () => {
  const row = (round, outcome, time) => ({ key: `${round}`, id: 'a', name: 'A', method: 'GET', folder: '', round, outcome, time, ...(outcome === 'failed' && { why: 'No', status: 500 }) });
  const { items, rounds } = runs.toPast({ id: 'r', at: 1, time: 9, environment: 'dev', suite: '', status: 'done', rounds: ['1', '2', '3'], items: [] }, 'c', [row(0, 'passed', 10), row(1, 'failed', 20), row(2, 'passed', 30)]);
  assert.deepEqual([rounds, items], [3, [{ id: 'a', name: 'A', method: 'GET', folder: '', outcome: 'failed', status: 500, time: 20, why: 'No' }]]);
});

const past = (id, at, outcomes, more = {}) => ({
  id, collectionId: 'c', at, environment: 'dev', suite: '', took: 1, rounds: 1, ...more,
  items: Object.entries(outcomes).map(([name, code]) => ({ id: name, name, method: 'GET', folder: '', outcome: { P: 'passed', F: 'failed', N: 'not sent' }[code], ...(code === 'F' && { why: 'Took 640 ms', check: 'Time is less than 500 ms' }) })),
});

test('a run is compared with the ones before it', () => {
  const all = [past('4', 4, { a: 'F' }), past('3', 3, { a: 'P', b: 'F', c: 'F', d: 'P' }), past('2', 2, { a: 'P', b: 'F', c: 'P', d: 'P' }), past('other', 2.5, { a: 'F' }, { environment: 'prod' }), past('1', 1, { b: 'P' })];
  const before = runs.runsBefore(all, { id: '4', at: 4, environment: 'dev', suite: '' });
  assert.deepEqual(before.map(({ id }) => id), ['3', '2', '1']);
  const news = (id, outcome) => runs.newsOf({ id, outcome }, before);
  assert.deepEqual(news('a', 'failed'), { isChanged: true, tag: 'new failure' });
  assert.deepEqual(news('b', 'failed'), { isChanged: false, tag: 'again', times: 3 });
  assert.deepEqual(news('c', 'passed'), { isChanged: true, tag: 'fixed' });
  assert.deepEqual(news('c', 'failed'), { isChanged: false });
  assert.deepEqual(news('d', 'not sent'), { isChanged: true });
  assert.deepEqual(news('new', 'failed'), { isChanged: false });
  assert.deepEqual(runs.compareRuns(all[2], all[1]).filter(({ isChanged }) => isChanged).map(({ id }) => id), ['c']);
  assert.deepEqual(runs.oftenFailing(all).map(({ id, failed, of, notes }) => [id, failed, of, notes]), [
    ['b', 2, 3, ['Always the same check: Time is less than 500 ms']], ['a', 2, 4, ['Always the same check: Time is less than 500 ms']],
  ]);
});

test('only the latest runs are kept', () => {
  const many = Array.from({ length: 25 }, (_, i) => past(`${i}`, i, { a: 'P' }));
  const kept = runs.trimRuns([...many, past('x', 5, { a: 'P' }, { collectionId: 'other' })]);
  assert.deepEqual([kept.length, kept[0].id, kept.some(({ id }) => id === '4')], [21, '24', false]);
});

test('checks are described like a person would', () => {
  const check = (type, condition, expected, actual) => ({ type, condition, expected, actual });
  assert.equal(checks.titleOf(check('res.responseTime', 'lt', '500', 640)), 'Time is less than 500 ms');
  assert.equal(checks.reasonOf(check('res.responseTime', 'lt', '500', 640)), 'Took 640 ms, expected less than 500 ms');
  assert.equal(checks.reasonOf(check('res.status', 'between', '200, 299', 404)), 'Status is 404, expected between 200 and 299');
  assert.equal(checks.reasonOf(check("res.headers['content-type']", 'contains', 'json', 'text/html')), 'Content-Type is text/html, expected that it contains json');
  assert.equal(checks.reasonOf(check('res.body.id', 'isDefined', undefined, undefined)), '$.id is missing');
  assert.equal(checks.gotOf(check('res.body.items', 'isArray', undefined, { a: 1 })), 'Got {"a":1}');
});

test('data files give the variables of each round', () => {
  assert.deepEqual(dataFile.readRows('a.csv', '\uFEFFsku,note\r\nTEE-01,"a, ""b""\nc"\r\n\r\nTEE-02,\r\n'), [{ sku: 'TEE-01', note: 'a, "b"\nc' }, { sku: 'TEE-02', note: '' }]);
  assert.deepEqual(dataFile.readRows('a.csv', 'a;b\n1,5;2'), [{ a: '1,5', b: '2' }]);
  assert.deepEqual(dataFile.readRows('a.json', '[{"id": 7, "ok": true}]'), [{ id: 7, ok: true }]);
  const wrong = (name, text) => { try { dataFile.readRows(name, text); return 'read'; } catch (error) { return error.message; } };
  assert.match(wrong('a.csv', 'First name\nAda'), /"First name" can't be the name of a variable/);
  assert.equal(wrong('a.csv', 'a,b'), 'it has no rows');
  assert.equal(wrong('a.csv', 'a\n1,2'), 'row 1 has more values than there are columns');
  assert.equal(wrong('a.csv', 'a\n"1'), 'a quoted value has no end');
  assert.equal(wrong('a.json', '{"a": 1}'), 'it has to be a list of objects');
});
