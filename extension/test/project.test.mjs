// Checks that collections survive the way to project files and back, and that they run on the shared engine.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readProject, readWorkspace } from '@pingpong-js/core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const sample = fileURLToPath(new URL('../../format/cases/project/', import.meta.url));

let vite, api, base, project, runner, zip, assertions, workspace, draft, backup, history, postman, encryption, send;
const received = [];
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0x00, 0xfe]);
before(async () => {
  vite = await createServer({ root, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  project = await vite.ssrLoadModule('/utils/project.ts');
  runner = await vite.ssrLoadModule('/utils/collectionRunner.ts');
  zip = await vite.ssrLoadModule('/utils/projectZip.ts');
  workspace = await vite.ssrLoadModule('/utils/workspace.ts');
  backup = await vite.ssrLoadModule('/utils/backup.ts');
  draft = await vite.ssrLoadModule('/utils/draft.ts');
  history = await vite.ssrLoadModule('/utils/history.ts');
  postman = (await vite.ssrLoadModule('/utils/collectionImportExport.ts')).CollectionImportExport;
  encryption = await vite.ssrLoadModule('/utils/encryption.ts');
  send = await vite.ssrLoadModule('/utils/send.ts');
  assertions = await vite.ssrLoadModule('/utils/assertions.ts');

  api = createHttpServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    received.push({ method: request.method, url: request.url, headers: request.headers, body });
    const reply = (status, data) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
    if (request.url === '/login') return reply(200, { token: 't-1', user: { id: 7 } });
    if (request.url === '/logo') return response.writeHead(200, { 'content-type': 'image/png' }).end(PNG);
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
const roundTrip = (request) => stored(draft.toRequest(draft.toDraft(request)));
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
    Object.assign(request, roundTrip(request));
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

/** A collection as the extension saved it before it knew the format, after the update of older data */
const olderCollection = () => workspace.withBracedVariables({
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
}, localEnvironments());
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
  const results = (await new runner.CollectionRunner(collection, { environments: localEnvironments(), activeEnvironment: 'local' }).runAll(project.allRequests(collection)));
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
  const results = await run.runAll(run.suiteRequests());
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
  const results = await new runner.CollectionRunner({ id: 'c', name: 'C', requests }).runAll(requests);
  assert.deepEqual(results.map(({ status, statusText, passed }) => [status, statusText, passed]), [[0, 'Not sent', false], [0, 'Not sent', false], [0, 'Error', false]]);
  assert.match(results[0].error, /nothing/);
  assert.match(results[2].error, /timeout/i);
  assert.deepEqual(received.map(({ url }) => url), ['/slow']);
});

test('parameters change the url without touching the rest of it', () => {
  const url = '{{base}}/users/:id?q={{term}}&id=1&id=2&space=a+b#top';
  const params = draft.queryFields(url);
  assert.deepEqual(params.map(({ name, value }) => [name, value]), [['q', '{{term}}'], ['id', '1'], ['id', '2'], ['space', 'a b']]);
  assert.equal(draft.withQuery(url, params), url);
  params[1].enabled = false;
  assert.equal(draft.withQuery(url, [...params, { name: 'new', value: 'a&b', enabled: true }, { name: '', value: '', enabled: true }]), '{{base}}/users/:id?q={{term}}&id=2&space=a+b&new=a%26b#top');
  assert.equal(draft.withQuery(url, []), '{{base}}/users/:id#top');
});

test('what is switched off is saved, exported and never sent', async () => {
  const off = { name: 'X-Debug', value: '1', enabled: false };
  const edited = { ...draft.newDraft(), method: 'POST', url: `${base}/users/x`, params: [{ ...off, name: 'draft' }], headers: [off], bodyType: 'form', form: [{ name: 'a', value: '{{x}} & 1', enabled: true }, { ...off, name: 'b' }] };
  const request = { id: 'r', name: 'R', ...stored(draft.toRequest(draft.withBodyType(edited, 'form'))) };
  const { headers, params, form, ...rest } = draft.toDraft(request);
  assert.deepEqual([headers.map(({ name, enabled }) => [name, enabled]), params, form], [[['Content-Type', true], ['X-Debug', false]], edited.params, edited.form]);
  assert.equal(rest.bodyType, 'form');

  const { files } = project.collectionToFiles({ id: 'c', name: 'C', variables: [{ key: 'x', value: '1', enabled: true }], requests: [request] });
  const { http } = readProject(files).requests.get('r.yml');
  assert.deepEqual([http.params, http.headers.at(-1), http.body.data], [
    [{ name: 'draft', value: '1', type: 'query', disabled: true }],
    { name: 'X-Debug', value: '1', disabled: true },
    [{ name: 'a', value: '{{x}} & 1' }, { name: 'b', value: '1', disabled: true }],
  ]);
  const again = importFiles(files).collection.requests[0];
  assert.deepEqual(draft.toRequest(draft.toDraft(again)).disabledHeaders, [{ name: 'X-Debug', value: '1' }]);

  received.length = 0;
  await new runner.CollectionRunner({ id: 'c', name: 'C', variables: [{ key: 'x', value: '1', enabled: true }], requests: [request] }).runRequest(request);
  assert.equal(received[0].url, '/users/x');
  assert.equal(received[0].body, 'a=1+%26+1');
  assert.equal(received[0].headers['x-debug'], undefined);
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

const workspaceFiles = () => ({
  'workspace.yml': 'opencollection: 1.0.0\n# Shop team\ninfo:\n  name: Orbit Store\n  type: workspace\ncollections:\n  - name: Store API\n    path: ./collections/store\n  - name: Cloned later\n    path: collections/remote\n    remote: https://git.test/x.git\n',
  'environments/staging.yml': `name: staging # shared\nvariables:\n  - name: host\n    value: ${base}\n  - name: id\n    value: "1"\n  - name: key\n    secret: true\n`,
  'collections/store/opencollection.yml': 'opencollection: 1.0.0\ninfo:\n  name: Store API\nrequest:\n  variables:\n    - name: id\n      value: "7"\n',
  'collections/store/user.yml': 'info: {name: User, type: http}\nhttp:\n  method: GET\n  url: "{{host}}/users/{{id}}?key={{key}}"\n  auth: {type: bearer, token: t-1}\n',
  'notes/readme.yml': 'a: 1\n',
});
const importWorkspace = (files) => stored(workspace.filesToWorkspace(files, () => `id-${++ids}`));
const exportWorkspace = ({ workspace: item, collections, environments }) => workspace.workspaceToFiles(item, collections, environments);

test('a workspace that was only imported is exported unchanged', () => {
  const files = workspaceFiles();
  const imported = importWorkspace(zip.unzipProject(zip.zipProject('orbit-store', files)));
  assert.deepEqual(imported.notShown, ['collections/remote: opencollection.yml is missing']);
  assert.deepEqual(exportWorkspace(imported), { files, leftOut: [], typed: [] });
});

test('new collections and environments join a workspace without secrets', () => {
  const imported = importWorkspace(workspaceFiles());
  imported.collections.push({ ...olderCollection(), name: 'Store' });
  imported.environments.push({ name: 'Staging', variables: [{ key: 'pin', value: 'pin-1', enabled: true, isSecret: true }, { key: 'not valid', value: 'x', enabled: true }] }, { name: 'empty', variables: [] });
  imported.workspace.name = 'Renamed';
  const { files, leftOut } = exportWorkspace(imported);
  assert.deepEqual(changedFiles(files, workspaceFiles()).filter((path) => !path.startsWith('collections/store-2/')), ['environments/staging-2.yml', 'workspace.yml']);
  assert.match(files['workspace.yml'], /# Shop team\ninfo:\n  name: Renamed[^]*store\n[^]*path: collections\/store-2\n[^]*remote: https/);
  assert.doesNotMatch(JSON.stringify(files), /pin-1/);
  assert.equal(leftOut.length, 2);
  const read = readWorkspace(files);
  assert.deepEqual([...read.collections.keys()], ['collections/store', 'collections/store-2']);
  assert.deepEqual([...read.collections.values()].flatMap((item) => [...item.project.problems]), []);
});

test('a workspace environment fills in what the collection does not set itself', async () => {
  const { collections: [collection], environments } = importWorkspace(workspaceFiles());
  environments[0].variables.find(({ key }) => key === 'key').value = 'k 1';
  received.length = 0;
  const run = new runner.CollectionRunner(collection, { environments, activeEnvironment: 'staging' });
  const [result] = await run.runAll(project.allRequests(collection));
  assert.equal(result.error, undefined);
  assert.equal(received[0].url, '/users/7?key=k%201');
  // Alone, the collection takes along what it uses
  const { files } = project.collectionToFiles(collection, environments);
  assert.deepEqual(readProject(files).environments.get('staging').variables, [{ name: 'host', value: base }, { name: 'key', secret: true }]);
});

test('items can be moved and copied', () => {
  const request = (id) => ({ id, name: id, method: 'GET', url: `https://a.test/${id}` });
  const folder = (id, requests, folders = []) => ({ id, type: 'folder', name: id, requests, folders });
  const collection = { id: 'c', name: 'c', requests: [request('a'), request('b'), folder('f', [request('x'), folder('g', [request('y')])])], folders: [folder('h', [])] };
  const shape = (node) => [...project.requestsIn(node).map(({ id }) => id), ...project.foldersIn(node).map((child) => ({ [child.id]: shape(child) }))];
  const before = structuredClone(collection);
  const moves = [
    ['b', 'a', 'before', ['b', 'a', { f: ['x', { g: ['y'] }] }, { h: [] }]],
    ['a', 'y', 'after', ['b', { f: ['x', { g: ['y', 'a'] }] }, { h: [] }]],
    ['y', 'c', 'inside', ['a', 'b', 'y', { f: ['x', { g: [] }] }, { h: [] }]],
    ['g', 'h', 'inside', ['a', 'b', { f: ['x'] }, { h: [{ g: ['y'] }] }]],
    ['h', 'g', 'before', ['a', 'b', { f: ['x', { h: [] }, { g: ['y'] }] }]],
  ];
  for (const [id, target, place, expected] of moves) assert.deepEqual(shape(project.moveItem(collection, id, target, place)), expected, `${id} ${place} ${target}`);
  // Into itself or its own contents, next to another kind, into a request, or something that isn't there
  for (const [id, target, place] of [['f', 'g', 'inside'], ['f', 'f', 'inside'], ['a', 'a', 'after'], ['a', 'h', 'before'], ['a', 'b', 'inside'], ['a', 'c', 'before'], ['z', 'a', 'before']]) {
    assert.equal(project.moveItem(collection, id, target, place), collection, `${id} ${place} ${target}`);
  }
  let count = 0;
  const copy = project.copyItem(collection, () => `new-${count++}`);
  assert.equal(count, 8);
  assert.equal(project.allRequests(copy).length, 4);
  assert.ok(project.allRequests(copy).every(({ id }) => id.startsWith('new-')));
  assert.deepEqual(collection, before);
});

test('a run can stop, pause, be cancelled, and send several requests at once', async () => {
  const requests = ['1', '2', '3', '4', '5'].map((id) => ({ id, name: id, method: 'GET', url: 'http://unused.test' }));
  const run = async ({ fails = [], ...options }) => {
    const all = new runner.CollectionRunner({ id: 'c', name: 'C', requests });
    const log = { most: 0, started: [], done: [] };
    let active = 0;
    all.runRequest = async ({ id }) => {
      log.most = Math.max(log.most, ++active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active--;
      return { requestId: id, passed: !fails.includes(id) };
    };
    const results = await all.runAll(requests, { ...options, onStart: (i) => log.started.push(i), onResult: (_, i) => { log.done.push(i); options.after?.(i); } });
    return { ...log, results: results.map((result) => result?.requestId) };
  };
  assert.deepEqual(await run({}), { most: 1, started: [0, 1, 2, 3, 4], done: [0, 1, 2, 3, 4], results: ['1', '2', '3', '4', '5'] });
  assert.deepEqual((await run({ stopOnError: true, fails: ['2'] })).results, ['1', '2', undefined, undefined, undefined]);
  const several = await run({ concurrent: 3 });
  assert.equal(several.most, 3);
  assert.deepEqual(several.results, ['1', '2', '3', '4', '5']);
  const cancelled = { isCancelled: false };
  assert.deepEqual((await run({ control: cancelled, after: (i) => { cancelled.isCancelled = i === 1; } })).done, [0, 1]);
  const paused = { isPaused: false };
  let waited = 0;
  const start = Date.now();
  await run({ control: paused, after: (i) => {
    if (i !== 2) return;
    paused.isPaused = true;
    setTimeout(() => { waited = Date.now() - start; paused.isPaused = false; }, 50);
  } });
  assert.ok(waited >= 50 && Date.now() - start >= waited);
});

test('a backup holds no secrets, and only known data is restored', () => {
  const data = {
    passphraseHash: 'hash', cookieJar: [{ value: 'cookie-secret' }], unknown: 1, themeMode: 'dark', activeEnvironment_w1: 'dev',
    environments: [{ name: 'dev', variables: [{ key: 'token', value: 'env-secret', isSecret: true }, { key: 'base', value: 'https://a.test' }] }],
    collections: [{ id: 'c', name: 'C', variables: [{ key: 'k', value: 'collection-secret', isSecret: true }], requests: [
      { id: '1', url: '{{base}}/x', headers: { Authorization: 'Bearer header-secret', 'X-Api-Key': '{{token}}', Accept: 'text/plain' }, auth: { type: 'apikey', key: 'X-Key', value: 'auth-secret' } },
      { id: 'f', type: 'folder', name: 'F', requests: [{ id: '2', headers: { authorization: 'Bearer {{token}}' }, auth: { type: 'basic', username: 'me', password: 'basic-secret' }, disabledHeaders: [{ name: 'Cookie', value: 'off-secret' }] }] },
    ] }],
    history: [{ id: 'h', request: { headers: { cookie: 'history-secret' }, auth: { type: 'bearer', token: 'bearer-secret' } }, response: { body: 'ok', headers: { 'set-cookie': ['session-secret'], etag: '1' } } }, { id: 'locked', encrypted: true, request: 'x', response: 'y' }],
  };
  const before = structuredClone(data);
  const saved = backup.toBackup(data);
  assert.doesNotMatch(JSON.stringify(saved), /secret"|secret'|hash|cookie-secret|locked/);
  assert.deepEqual(data, before);
  const [first, folder] = saved.collections[0].requests;
  assert.deepEqual(first.headers, { Authorization: '', 'X-Api-Key': '{{token}}', Accept: 'text/plain' });
  assert.deepEqual(folder.requests[0], { id: '2', headers: { authorization: 'Bearer {{token}}' }, auth: { type: 'basic', username: 'me', password: '' }, disabledHeaders: [{ name: 'Cookie', value: '' }] });
  assert.equal(saved.environments[0].variables[1].value, 'https://a.test');
  assert.deepEqual(saved.history[0].response, { body: 'ok', headers: { 'set-cookie': '', etag: '1' } });

  assert.deepEqual(backup.fromBackup({ ...saved, passphraseHash: 'x', other: 1 }), { variablesConverted: false, ...saved });
  // What is encrypted here is in no backup, so an import can't take it away
  const here = [{ id: 'mine', encrypted: true, timestamp: '2026-02' }, { id: 'readable', timestamp: '2026-01' }];
  assert.deepEqual(backup.fromBackup({ history: [{ id: 'new', request: {}, timestamp: '2026-03' }, { id: 'old', request: {}, timestamp: '2026-01' }] }, here).history.map(({ id }) => id), ['new', 'mine', 'old']);
  assert.equal(backup.fromBackup({ collections: [] }, here).history, undefined);
  assert.equal(saved.activeEnvironment_w1, 'dev');
  for (const wrong of [null, [], {}, { collections: 'x' }, { collections: [{ name: 'no id' }] }, { environments: [{ name: 'a' }] }, { history: [1] }]) assert.throws(() => backup.fromBackup(wrong), undefined, JSON.stringify(wrong));
});

test('settings that older versions kept apart from a collection move into it', () => {
  const older = { variables: [{ key: 'a', value: '1', enabled: true }], assertions: [{ expression: 'res.status', operator: 'eq', value: '200' }], boundEnvironment: 'dev' };
  assert.deepEqual(workspace.withOlderSettings({ id: 'c' }, older), { id: 'c', variables: older.variables, assertions: older.assertions, environment: 'dev' });
  // What was changed since stays, and "default" was not a choice
  assert.deepEqual(workspace.withOlderSettings({ id: 'c', variables: [] }, { ...older, assertions: [], boundEnvironment: 'default' }), { id: 'c', variables: [] });
  assert.deepEqual(workspace.withOlderSettings({ id: 'c' }), { id: 'c' });
});

test('the example collection of older versions gets working addresses, and nothing else changes', () => {
  const example = { id: 'default-sitemap-collection', name: 'Mine', requests: [{ url: 'https://api.mockly.codes/users' }, { url: 'https://example.com' }] };
  assert.deepEqual(workspace.withWorkingExample(example), { ...example, requests: [{ url: 'https://api.lemock.dev/users' }, { url: 'https://example.com' }] });
  for (const other of [{ ...example, id: 'own' }, workspace.withWorkingExample(example)]) assert.equal(workspace.withWorkingExample(other), other);
});

test('a $name in a request is text, and older ones that named a variable are updated once', async () => {
  const environments = [{ name: 'dev', variables: [{ key: 'id', value: 'env-secret', enabled: true, isSecret: true }, { key: 'host', value: base, enabled: true }] }];
  const query = '{"query":"query Q($id: ID!) { user(id: $id) { name } }"}';
  const request = { id: 'q', name: 'Q', method: 'POST', url: `${base}/graphql`, headers: { 'Content-Type': 'application/json', 'X-Cost': '$id ${id}' }, body: query };
  received.length = 0;
  await new runner.CollectionRunner({ id: 'c', name: 'C', requests: [request] }, { environments, activeEnvironment: 'dev' }).runRequest(request);
  assert.equal(received[0].body, query);
  assert.equal(received[0].headers['x-cost'], '$id ${id}');

  const older = { id: 'c', requests: [{ ...request, url: '$host/graphql?a=${id}&b=$other' }, { id: 'f', type: 'folder', requests: [{ url: '$token', extracts: [{ name: 'token' }] }, { url: '$host', file: {} }] }] };
  const [first, folder] = workspace.withBracedVariables(older, environments).requests;
  assert.deepEqual([first.url, first.headers['X-Cost'], first.body], ['{{host}}/graphql?a={{id}}&b=$other', '{{id}} {{id}}', query]);
  assert.deepEqual(folder.requests.map(({ url }) => url), ['{{token}}', '$host']);
  const imported = postman.importFromJSON(JSON.stringify({ name: 'Old', requests: [{ ...request, url: '$host/a' }] }), environments).collection;
  assert.equal(imported.requests[0].url, '{{host}}/a');
});

test('tokens typed in requests stay out of exports, and the ones an imported file has stay in it', () => {
  const typed = { id: 'c', name: 'C', requests: [
    { id: '1', name: 'Bearer', method: 'GET', url: 'https://a.test', auth: { type: 'bearer', token: 'typed-1' }, disabledHeaders: [{ name: 'Cookie', value: 'typed-2' }] },
    { id: 'f', type: 'folder', name: 'F', requests: [{ id: '2', name: 'Header', method: 'GET', url: 'https://a.test', headers: { 'X-Api-Key': 'typed-3', Accept: 'text/plain' } }] },
    { id: '3', name: 'Variable', method: 'GET', url: 'https://a.test', auth: { type: 'bearer', token: '{{token}}' } },
  ] };
  const before = structuredClone(typed);
  const safe = project.withoutTypedCredentials(typed);
  assert.deepEqual(safe.typed, ['Bearer', 'Header']);
  assert.deepEqual(typed, before);
  const { files } = project.collectionToFiles(safe.collection);
  assert.doesNotMatch(JSON.stringify(files) + postman.exportAsJSON(safe.collection), /typed-/);
  assert.match(files['variable.yml'], /\{\{token\}\}/);
  assert.match(files['f/header.yml'], /text\/plain/);

  const imported = importWorkspace(workspaceFiles());
  assert.deepEqual(exportWorkspace(imported).files, workspaceFiles());
  const [request] = project.allRequests(imported.collections[0]);
  Object.assign(request, { url: '{{host}}/me', headers: { Authorization: 'typed-4' } });
  const changed = exportWorkspace(imported);
  assert.deepEqual(changed.typed, ['Store API / User']);
  assert.doesNotMatch(JSON.stringify(changed.files), /typed-/);
  assert.match(changed.files['collections/store/user.yml'], /\/me[^]*t-1/);
});

test('a passphrase is recognized, also one that an older version stored', async () => {
  const check = await encryption.passphraseCheck('correct horse');
  assert.ok(!encryption.isOlderCheck(check));
  const older = '8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4'; // SHA-256 of "hi"
  assert.ok(encryption.isOlderCheck(older));
  const { error } = console;
  console.error = () => {};
  assert.deepEqual(await Promise.all([['correct horse', check], ['wrong', check], ['hi', older], ['wrong', older]].map(([text, stored]) => encryption.verifyPassphrase(text, stored))), [true, false, true, false]);
  console.error = error;
});

test('the history lets go of the oldest, for each workspace and when it gets too large', () => {
  const item = (id, workspace, length = 0) => ({ id, workspace, text: 'x'.repeat(length) });
  const ids = (items) => items.map(({ id }) => id).join('');
  assert.equal(ids(history.trimHistory([item('a', 'w1'), item('b'), item('c', 'w1'), item('d', 'default'), item('e', 'w1'), item('f')], 2)), 'abcd');
  assert.equal(ids(history.trimHistory(['a', 'b', 'c', 'd', 'e'].map((id) => item(id, 'w', 900_000)), 100)), 'abcd');
  // One that is too large itself doesn't take the others with it
  assert.equal(ids(history.trimHistory([item('a', 'w', 4_000_001), item('b', 'w')], 100)), 'b');
  const response = { body: 'x'.repeat(1_000_001), size: 1 };
  assert.deepEqual(history.withoutLargeBody(response), { body: '', base64: undefined, isBodyLeftOut: true, size: 1 });
  assert.equal(history.withoutLargeBody({ ...response, body: 'x' }).body, 'x');
});

test('a file in a response keeps its bytes', async () => {
  const request = { id: 'r', name: 'Logo', method: 'GET', url: `${base}/logo` };
  const result = await new runner.CollectionRunner({ id: 'c', name: 'C', requests: [request] }).runRequest(request);
  assert.deepEqual([result.status, result.size, result.passed], [200, PNG.length, true]);
  assert.deepEqual(Buffer.from(result.base64, 'base64'), PNG);
  assert.equal(send.toResponse(result).body, '');
  // Text in an older encoding is still shown
  assert.equal(send.toResponse({ ...result, body: 'caf\uFFFD', headers: { 'content-type': 'text/plain; charset=iso-8859-1' } }).body, 'caf\uFFFD');
});

test('a Postman collection keeps its auth, forms, variables and what is switched off', async () => {
  const list = (values) => Object.entries(values).map(([key, value]) => ({ key, value }));
  const { collection, leftOut } = postman.importFromJSON(JSON.stringify({
    info: { name: 'Shop', description: { content: 'About it' } },
    auth: { type: 'bearer', bearer: list({ token: '{{token}}' }) },
    variable: [{ key: 'host', value: base }, { key: 'token', value: 't-1', type: 'secret' }, { key: 'off', value: 1, disabled: true }, { key: 'not valid', value: 'x' }],
    item: [
      { name: 'Form', request: { method: 'POST', url: { raw: '{{host}}/form?a=1', query: [{ key: 'a', value: '1' }, { key: 'b', value: '2', disabled: true }] }, header: [{ key: 'X-On', value: '1' }, { key: 'X-Off', value: '2', disabled: true }], body: { mode: 'urlencoded', urlencoded: [{ key: 'q', value: 'a & {{off}}', disabled: true }, { key: 'name', value: 'Ada L' }] } } },
      { name: 'Folder', auth: { type: 'basic', basic: { username: 'me', password: 'pw' } }, item: [
        { name: 'User', event: [{ listen: 'test', script: { exec: ['pm.test()'] } }], request: { method: 'GET', url: { raw: '{{host}}/users/:id', variable: [{ key: 'id', value: '7' }] } } },
        { name: 'Key', request: { auth: { type: 'apikey', apikey: list({ key: 'k', value: 'v', in: 'query' }) }, url: 'https://a.test' } },
        { name: 'Open', request: { auth: { type: 'noauth' }, url: 'https://a.test' } },
      ] },
      { name: 'Graph', request: { method: 'POST', auth: { type: 'oauth2' }, url: '{{host}}/graphql', body: { mode: 'graphql', graphql: { query: 'query Q($id: ID!) { a }', variables: '{"id": {{off}}}' } } } },
      { name: 'Upload', request: { method: 'POST', url: '{{host}}/{{$guid}}', body: { mode: 'formdata', formdata: [{ key: 'file', type: 'file' }] } } },
      { name: 'Raw', request: { method: 'POST', url: '{{host}}/raw', body: { mode: 'raw', raw: '<a/>', options: { raw: { language: 'xml' } } } } },
      { name: 'Short', request: 'https://a.test/short' },
    ],
  }));
  assert.deepEqual(leftOut, ['The variable "not valid", because of its name', 'User: its scripts', 'Graph: its authorization, of the type oauth2', 'Upload: its multipart form', 'Upload: the value of {{$guid}}, which only Postman fills in'].sort((a, b) => leftOut.indexOf(a) - leftOut.indexOf(b)));
  assert.equal(collection.description, 'About it');
  assert.deepEqual(collection.variables, [{ key: 'host', value: base, enabled: true }, { key: 'token', value: 't-1', enabled: true, isSecret: true }, { key: 'off', value: '1', enabled: false }]);
  const at = (name) => findRequest(collection, name);
  assert.deepEqual([at('Form').body, at('Form').disabledForm, at('Form').disabledHeaders, at('Form').disabledParams], ['name=Ada%20L', [{ name: 'q', value: 'a & {{off}}' }], [{ name: 'X-Off', value: '2' }], [{ name: 'b', value: '2' }]]);
  assert.deepEqual(['User', 'Key', 'Open', 'Graph'].map((name) => at(name).auth), [{ type: 'basic', username: 'me', password: 'pw' }, { type: 'apikey', key: 'k', value: 'v', placement: 'query' }, { type: 'none' }, { type: 'none' }]);
  assert.equal(at('User').url, '{{host}}/users/7');
  assert.equal(at('Graph').body, '{"query":"query Q($id: ID!) { a }","variables":{"id": {{off}}}}');
  assert.equal(at('Raw').headers['Content-Type'], 'application/xml');
  assert.equal(at('Short').url, 'https://a.test/short');

  received.length = 0;
  const { error } = await new runner.CollectionRunner(stored(collection)).runRequest(at('Form'));
  assert.equal(error, undefined);
  const { url, body, headers } = received[0];
  assert.deepEqual([url, body, headers.authorization, headers['x-on'], headers['x-off']], ['/form?a=1', 'name=Ada+L', 'Bearer t-1', '1', undefined]);
});
