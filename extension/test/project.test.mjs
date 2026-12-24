// Checks that collections survive the way to project files and back, and that they run on the shared engine.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readProject } from '@pingpong-js/core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const sample = fileURLToPath(new URL('../../format/cases/project/', import.meta.url));

let vite, api, base, project, runner, zip, assertions;
const received = [];
before(async () => {
  vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  project = await vite.ssrLoadModule('/utils/project.ts');
  runner = await vite.ssrLoadModule('/utils/collectionRunner.ts');
  zip = await vite.ssrLoadModule('/utils/projectZip.ts');
  assertions = await vite.ssrLoadModule('/utils/assertions.ts');
  // The HTTP client looks for these to pick its browser version, which is the one the extension uses
  globalThis.window = globalThis.document = {};

  api = createHttpServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    received.push({ method: request.method, url: request.url, headers: request.headers, body });
    const reply = (status, data) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
    if (request.url === '/login') return reply(200, { token: 't-1', user: { id: 7 } });
    if (request.url === '/slow') return setTimeout(() => reply(200, {}), 1500);
    if (request.url.startsWith('/users/7')) return request.headers.authorization === 'Bearer t-1' ? reply(200, { id: 7 }) : reply(401, {});
    return request.url.startsWith('/users/') ? reply(404, {}) : reply(200, { ok: true });
  });
  await new Promise((resolve) => api.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${api.address().port}`;
});
after(async () => {
  api.closeAllConnections();
  api.close();
  await vite.close();
});

function readFolder(folder, prefix = '') {
  return Object.assign({}, ...readdirSync(folder + prefix).map((name) => {
    const path = prefix + name;
    return statSync(folder + path).isDirectory() ? readFolder(folder, `${path}/`) : { [path]: readFileSync(folder + path, 'utf8') };
  }));
}

let ids = 0;
const importFiles = (files) => project.filesToCollection(files, () => `id-${++ids}`);
/** What storage does to a collection between an import and an export */
const stored = (data) => JSON.parse(JSON.stringify(data));
const importSample = () => stored(importFiles(readFolder(sample)));
const findRequest = (collection, name) => project.allRequests(collection).find((request) => request.name === name);
const changedFiles = (files, original) =>
  [...new Set([...Object.keys(files), ...Object.keys(original)])].filter((path) => files[path] !== original[path]).sort();

test('a project that was only imported is exported unchanged', () => {
  const { collection, environments, notShown } = importSample();
  assert.deepEqual(notShown, []);
  assert.deepEqual(project.collectionToFiles(collection, environments).files, readFolder(sample));
});

test('opening and saving a request without an edit changes nothing', () => {
  const { collection, environments } = importSample();
  for (const request of project.allRequests(collection)) {
    const { params, ...shown } = project.toRequestData(request);
    Object.assign(request, shown);
  }
  assert.deepEqual(project.collectionToFiles(collection, environments).files, readFolder(sample));
});

test('an edit changes its own file and keeps comments and fields the extension does not know', () => {
  const files = readFolder(sample);
  files['users/missing.yml'] = `# Why this exists\n${files['users/missing.yml']}x-team: billing # owner\n`;
  const { collection, environments } = stored(importFiles(files));
  findRequest(collection, 'Missing user').url = '{{baseUrl}}/users/998?full=true';
  const after = project.collectionToFiles(collection, environments).files;
  assert.deepEqual(changedFiles(after, files), ['users/missing.yml']);
  const text = after['users/missing.yml'];
  assert.match(text, /^# Why this exists\n/);
  assert.match(text, /x-team: billing # owner/);
  const { http } = readProject(after).requests.get('users/missing.yml');
  assert.deepEqual(http, { method: 'GET', url: '{{baseUrl}}/users/998?full=true', params: [{ name: 'full', value: 'true', type: 'query' }] });
});

test('suites follow a moved request, but not a copy of one', () => {
  const { collection, environments } = importSample();
  const [folder] = project.foldersIn(collection);
  const login = findRequest(collection, 'Login');
  collection.requests.push({ ...login, id: 'copy', name: 'Login (Copy)' });
  const steps = () => readProject(project.collectionToFiles(collection, environments).files).suites.get('suites/smoke.suite.yaml').steps;
  assert.deepEqual(steps(), [{ request: 'users/login.yml' }, { request: 'users/profile.yml' }]);

  folder.requests = folder.requests.filter((request) => request !== login);
  collection.requests = [login];
  assert.deepEqual(steps(), [{ request: 'login.yml' }, { request: 'users/profile.yml' }]);
});

test('files that cannot be shown are named and stay in the project', () => {
  const files = { ...readFolder(sample), 'socket.yml': 'info: {name: Live, type: websocket}\nwebsocket: {url: "wss://x.test"}\n' };
  const { collection, environments, notShown } = stored(importFiles(files));
  assert.equal(notShown.length, 1);
  assert.match(notShown[0], /^socket\.yml: /);
  assert.deepEqual(project.collectionToFiles(collection, environments).files, files);
});

/** A collection as the extension saved it before it knew the format */
const olderCollection = () => ({
  id: 'older',
  name: 'Older',
  requests: [
    { id: 'login', name: 'Login', method: 'POST', url: '{{host}}/login', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'user=ada&password=%7B%7Bpassword%7D%7D',
      extracts: [{ name: 'token', type: 'json', path: '$.token' }], assertions: [{ id: 'a', type: 'size', condition: 'lessThan', expected: 500 }] },
    { id: 'plain', name: 'No such user', method: 'GET', url: '${host}/users/999', headers: {} },
  ],
  folders: [{ id: 'f', type: 'folder', name: 'Users', folders: [], requests: [
    { id: 'expected', name: 'No such user', method: 'GET', url: '$host/users/999', assertions: [{ type: 'status', condition: 'equals', expected: '404' }] },
    { id: 'deep', type: 'folder', name: 'Deep', requests: [
      { id: 'profile', name: 'Profile', method: 'GET', url: '{{host}}/users/7?a=1&a=2', auth: { type: 'bearer', token: '{{token}}' },
        assertions: [{ type: 'body', condition: 'equals', jsonPath: '$.id', expected: 7 }, { type: 'header', condition: 'contains', field: 'Content-Type', expected: 'json' }] },
    ] },
  ] }],
});
const localEnvironments = () => [
  { name: 'local', variables: [
    { key: 'host', value: base, enabled: true },
    { key: 'password', value: 'pw & 1', enabled: true, isSecret: true },
    { key: 'unrelated', value: 'from-another-api', enabled: true },
  ] },
  { name: 'theirs', project: 'someone-else', variables: [{ key: 'host', value: 'http://other.test', enabled: true }] },
];

test('an older collection becomes a valid project without secrets or unrelated values', () => {
  const { files, leftOut } = project.collectionToFiles(olderCollection(), localEnvironments());
  assert.deepEqual(Object.keys(files).sort(), ['environments/local.yml', 'login.yml', 'no-such-user.yml', 'opencollection.yml', 'users/deep/folder.yml', 'users/deep/profile.yml', 'users/folder.yml', 'users/no-such-user.yml']);
  assert.deepEqual([...readProject(files).problems], []);
  assert.deepEqual(leftOut, ['Login: the check on response size']);
  assert.doesNotMatch(JSON.stringify(files), /pw & 1|from-another-api|other\.test/);

  const back = importFiles(files).collection;
  assert.deepEqual(project.allRequests(back).map(({ name }) => name), ['Login', 'No such user', 'No such user', 'Profile']);
});

test('a collection run passes values on, and needs a 2xx unless a request says otherwise', async () => {
  const collection = olderCollection();
  received.length = 0;
  const results = (await new runner.CollectionRunner(collection, { environments: localEnvironments(), activeEnvironment: 'local' }).runCollection(project.allRequests(collection))).results;
  assert.deepEqual(results.map(({ status, passed, error }) => [status, passed, error]), [[200, true, undefined], [404, false, undefined], [404, true, undefined], [200, true, undefined]]);
  assert.equal(received[0].body, 'user=ada&password=pw+%26+1');
  assert.equal(received[3].headers.authorization, 'Bearer t-1');
  assert.equal(received[3].url, '/users/7?a=1&a=2');
  assert.deepEqual(results[0].extractedVariables, { token: 't-1' });
  assert.deepEqual(results[0].assertions.map(({ type, passed }) => [type, passed]), [['size', true]]);
  assert.match(results[1].assertions[0].message, /Expected res\.status between 200, 299, got 404/);
});

test('suites run in their own order and environment', async () => {
  const { collection, environments } = importSample();
  const [dev] = environments;
  dev.variables.find(({ key }) => key === 'baseUrl').value = base;
  dev.variables.find(({ key }) => key === 'password').value = 'pw-1';
  const run = new runner.CollectionRunner(collection, { environments: [...localEnvironments(), dev], activeEnvironment: 'local', suite: 'suites/smoke.suite.yaml' });
  received.length = 0;
  const { results } = await run.runCollection(run.suiteRequests());
  assert.deepEqual(results.map(({ requestName, passed }) => [requestName, passed]), [['Login', true], ['Profile', true]]);
  assert.deepEqual(received.map(({ url }) => url), ['/login', '/users/7?verbose=true']);
  assert.equal(JSON.parse(received[0].body).password, 'pw-1');
});

test('mistakes are reported before anything is sent, and timeouts afterwards', async () => {
  const requests = [
    { id: 'typo', name: 'Typo', method: 'GET', url: `${base}/{{nothing}}` },
    { id: 'custom', name: 'Custom', method: 'GET', url: base, assertions: [{ type: 'custom', condition: 'custom', expected: 'response.ok && true' }] },
    { id: 'slow', name: 'Slow', method: 'GET', url: `${base}/slow`, requestSettings: { timeout: 200 } },
  ];
  received.length = 0;
  const { results } = await new runner.CollectionRunner({ id: 'c', name: 'C', requests }).runCollection(requests);
  assert.deepEqual(results.map(({ status, statusText, passed }) => [status, statusText, passed]), [[0, 'Not sent', false], [0, 'Not sent', false], [0, 'Error', false]]);
  assert.match(results[0].error, /nothing/);
  assert.match(results[2].error, /timeout/i);
  assert.deepEqual(received.map(({ url }) => url), ['/slow']);
});

test('the query can be read and replaced without touching the rest of the url', () => {
  const url = '{{base}}/users/:id?q={{term}}&id=1&id=2&space=a+b#top';
  assert.deepEqual(project.queryParams(url), { q: '{{term}}', id: '1,2', space: 'a b' });
  assert.equal(project.withQuery(url, { q: '{{term}}', id: '1,2', new: 'a&b' }), '{{base}}/users/:id?q={{term}}&id=1&id=2&new=a%26b#top');
  assert.equal(project.withQuery(url, {}), '{{base}}/users/:id#top');
  assert.deepEqual(project.formFields(project.formBody({ a: '{{x}} & 1', b: '' })), { a: '{{x}} & 1', b: '' });
});

test('text that looks like another type stays text', () => {
  for (const text of ['200', 'true', 'null', ' a ', '"quoted"', 'plain', '{{id}}', '-1']) {
    assert.equal(assertions.unquoteText(assertions.quoteText(text)), text);
  }
  assert.deepEqual(assertions.toProjectAssertion({ type: 'header', condition: 'equals', field: 'X-Id', expected: '42' }), { expression: "res.headers['x-id']", operator: 'eq', value: '"42"' });
});

test('a zip can be read with or without a folder around the project', () => {
  const files = readFolder(sample);
  assert.deepEqual(zip.unzipProject(zip.zipProject('example-api', files)), files);
  assert.deepEqual(zip.unzipProject(zip.zipProject('a/b', { ...files, '.git/x.yml': 'a: 1', 'notes.txt': 'x' })), files);
  assert.throws(() => zip.unzipProject(zip.zipProject('x', { 'a.yml': 'a: 1' })), /opencollection\.yml is missing/);
});
