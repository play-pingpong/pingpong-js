// Checks that collections survive the way to project files and back, and that they run on the shared engine.
import './pretend-browser.mjs';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readProject, readWorkspace } from '@pingpong-js/core';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const sample = fileURLToPath(new URL('../../format/cases/project/', import.meta.url));

let vite, api, base, project, runner, zip, assertions, workspace, draft, backup, history, postman, encryption, send, files, oauth, jsonTree, variables, curl, past, suites, importing, example, changes, search, storageUse;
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
  files = await vite.ssrLoadModule('/utils/files.ts');
  oauth = await vite.ssrLoadModule('/utils/oauth.ts');
  jsonTree = await vite.ssrLoadModule('/utils/jsonTree.ts');
  variables = await vite.ssrLoadModule('/utils/variables.ts');
  curl = await vite.ssrLoadModule('/utils/curl.ts');
  past = await vite.ssrLoadModule('/utils/past.ts');
  suites = await vite.ssrLoadModule('/utils/suites.ts');
  importing = await vite.ssrLoadModule('/utils/importing.ts');
  [example, changes, search, storageUse] = await Promise.all(['example', 'changes', 'search', 'storageUse'].map((name) => vite.ssrLoadModule(`/utils/${name}.ts`)));
  assertions = await vite.ssrLoadModule('/utils/assertions.ts');

  api = createHttpServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    received.push({ method: request.method, url: request.url, headers: request.headers, body });
    const reply = (status, data) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(data));
    if (request.url === '/login') return reply(200, { token: 't-1', user: { id: 7 } });
    if (request.url === '/token') {
      const fields = Object.fromEntries(new URLSearchParams(body));
      const isKnown = request.headers.authorization === `Basic ${Buffer.from('app:s-1').toString('base64')}`;
      const count = received.filter(({ url }) => url === '/token').length;
      return isKnown ? reply(200, { access_token: `${fields.grant_type}-${count}`, expires_in: count === 1 ? 1 : 3600, refresh_token: 'r-1' }) : reply(401, { error: 'invalid_client' });
    }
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
  const results = await run.runAll(suites.suitesOf(collection).get('suites/smoke.suite.yaml').requests);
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
  assert.equal(ids(history.trimHistory(['a', 'b', 'c', 'd', 'e'].map((id) => item(id, 'w', 6_000_000)), 100)), 'abcd');
  // One that is too large itself doesn't take the others with it
  assert.equal(ids(history.trimHistory([item('a', 'w', 25_000_001), item('b', 'w')], 100)), 'b');
  const response = { body: 'x'.repeat(5_000_001), size: 1 };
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
      { name: 'Graph', request: { method: 'POST', auth: { type: 'digest' }, url: '{{host}}/graphql', body: { mode: 'graphql', graphql: { query: 'query Q($id: ID!) { a }', variables: '{"id": {{off}}}' } } } },
      { name: 'Upload', request: { method: 'POST', url: '{{host}}/{{$guid}}', body: { mode: 'formdata', formdata: [{ key: 'file', type: 'file', src: '/Users/me/tote.jpg' }, { key: 'name', type: 'text', value: 'Tote', disabled: true }] }, auth: { type: 'oauth2', oauth2: list({ grant_type: 'client_credentials', accessTokenUrl: '{{host}}/token', clientId: 'app', clientSecret: 's-1', scope: 'read', client_authentication: 'body' }) } } },
      { name: 'Raw', request: { method: 'POST', url: '{{host}}/raw', body: { mode: 'raw', raw: '<a/>', options: { raw: { language: 'xml' } } } } },
      { name: 'Short', request: 'https://a.test/short' },
    ],
  }));
  assert.deepEqual(leftOut, ['The variable "not valid", because of its name', 'User: its scripts', 'Graph: its authorization, of the type digest', 'Upload: the value of {{$guid}}, which only Postman fills in'].sort((a, b) => leftOut.indexOf(a) - leftOut.indexOf(b)));
  assert.equal(collection.description, 'About it');
  assert.deepEqual(collection.variables, [{ key: 'host', value: base, enabled: true }, { key: 'token', value: 't-1', enabled: true, isSecret: true }, { key: 'off', value: '1', enabled: false }]);
  const at = (name) => findRequest(collection, name);
  assert.deepEqual([at('Form').body, at('Form').disabledForm, at('Form').disabledHeaders, at('Form').disabledParams], ['name=Ada%20L', [{ name: 'q', value: 'a & {{off}}' }], [{ name: 'X-Off', value: '2' }], [{ name: 'b', value: '2' }]]);
  assert.deepEqual(['User', 'Key', 'Open', 'Graph'].map((name) => at(name).auth), [{ type: 'inherit' }, { type: 'apikey', key: 'k', value: 'v', placement: 'query' }, { type: 'none' }, { type: 'none' }]);
  assert.deepEqual([collection, collection.folders[0]].map(({ defaults }) => defaults.auth), [{ type: 'bearer', token: '{{token}}' }, { type: 'basic', username: 'me', password: 'pw' }]);
  assert.equal(at('User').url, '{{host}}/users/7');
  assert.deepEqual(at('Graph').graphql, { query: 'query Q($id: ID!) { a }', variables: '{"id": {{off}}}' });
  assert.deepEqual(at('Upload').multipart, [{ name: 'file', type: 'file', value: ['tote.jpg'] }, { name: 'name', type: 'text', value: 'Tote', disabled: true }]);
  assert.deepEqual(at('Upload').auth, { type: 'oauth2', flow: 'client_credentials', authorizationUrl: '', accessTokenUrl: '{{host}}/token', scope: 'read', credentials: { clientId: 'app', clientSecret: 's-1', placement: 'body' } });
  const back = JSON.parse(postman.exportAsJSON(collection)).item.map(({ request }) => request?.body).filter((body) => ['graphql', 'formdata'].includes(body?.mode));
  assert.deepEqual(back, [
    { mode: 'graphql', graphql: { query: 'query Q($id: ID!) { a }', variables: '{"id": {{off}}}' } },
    { mode: 'formdata', formdata: [{ key: 'file', type: 'file', src: ['tote.jpg'] }, { key: 'name', type: 'text', value: 'Tote', disabled: true }] },
  ]);
  // What Postman reads again gives the same auth, and secret values stay here
  const again = postman.importFromJSON(postman.exportAsJSON(collection)).collection;
  const auths = (all) => [all, ...project.allFolders(all)].map(({ defaults }) => defaults?.auth).concat(project.allRequests(all).map(({ auth }) => auth));
  assert.deepEqual(auths(again), auths(collection));
  assert.deepEqual(again.variables, [{ key: 'host', value: base, enabled: true }, { key: 'token', value: '', enabled: true, isSecret: true }, { key: 'off', value: '1', enabled: false }]);
  assert.equal(at('Raw').headers['Content-Type'], 'application/xml');
  assert.equal(at('Short').url, 'https://a.test/short');

  received.length = 0;
  const { error } = await new runner.CollectionRunner(stored(collection)).runRequest(at('Form'));
  assert.equal(error, undefined);
  const { url, body, headers } = received[0];
  assert.deepEqual([url, body, headers.authorization, headers['x-on'], headers['x-off']], ['/form?a=1', 'name=Ada+L', 'Bearer t-1', '1', undefined]);
});

/** Saves what is in an editor, the way the app does */
const save = (request, changes) => stored({ ...request, ...draft.toRequest({ ...draft.toDraft(request), ...changes }) });
const yamlOf = (collection, path) => project.collectionToFiles(collection).files[path];

test('a request can become GraphQL or a form with files and back, and keeps the rest of its file', () => {
  const files = { 'opencollection.yml': 'opencollection: "1.0.0"\n', 'a.yml': `info:
  name: A
  type: http
  seq: 1
http:
  method: POST
  url: https://a.test/{{x}}
  headers: # these stay
    - name: X-One
      value: "1"
  body:
    type: json
    data: "{}"
  auth: inherit
docs: Kept
` };
  const { collection } = importFiles(files);
  const [request] = collection.requests;
  const put = (item) => ({ ...collection, requests: [item] });

  const graphql = save(request, { bodyType: 'graphql', graphql: { query: '{ me { id } }', variables: '' } });
  assert.equal(graphql.body, '');
  const asGraphql = yamlOf(put(graphql), 'a.yml');
  assert.match(asGraphql, /type: graphql/);
  assert.doesNotMatch(asGraphql, /^http:|variables|type: json/m);
  for (const kept of [/^graphql:/m, /X-One/, /auth: inherit/, /docs: Kept/, /query: "?\{ me \{ id \} \}/]) assert.match(asGraphql, kept);
  const again = importFiles({ ...files, 'a.yml': asGraphql }).collection;
  assert.equal(draft.toDraft(again.requests[0]).bodyType, 'graphql');
  assert.equal(yamlOf(again, 'a.yml'), asGraphql);
  const plain = yamlOf({ ...again, requests: [save(again.requests[0], { bodyType: 'text', body: 'hi' })] }, 'a.yml');
  assert.match(plain, /^http:/m);
  assert.doesNotMatch(plain, /graphql/);

  const form = save(request, { bodyType: 'multipart', parts: [{ name: 'photo', type: 'file', value: 'a.jpg', enabled: true }, { name: 'name', type: 'text', value: 'Tote', enabled: false }] });
  const { files: written, leftOut } = project.collectionToFiles({ ...put(form), requests: [{ ...form, file: undefined }] });
  assert.match(written['a.yml'], /type: multipart-form/);
  // Bruno needs to be told where the token goes
  const oauth2 = { type: 'oauth2', flow: 'client_credentials', accessTokenUrl: 'https://a.test/token', token: 'left over' };
  const withToken = yamlOf(put({ ...save(request, { auth: oauth2 }) }), 'a.yml');
  assert.match(withToken, /tokenConfig:\s+placement:\s+header: Bearer/);
  assert.doesNotMatch(withToken, /left over/);
  assert.deepEqual(leftOut, ['A: the content of a.jpg. Put it in the project folder']);
  assert.doesNotMatch(yamlOf(put({ ...form, method: 'GET' }), 'a.yml'), /multipart/);
});

test('several files in one part are shown, and only an edit rewrites them', () => {
  const text = `info:
  name: Up
  type: http
http:
  method: POST
  url: https://a.test/
  body:
    type: multipart-form
    data:
      - name: photo
        type: file
        value: [images/a.jpg, images/b.jpg]
        description: Both sides
runtime:
  actions:
    - type: set-variable
      phase: after-response
      selector: { expression: res.body.id, method: jsonq }
      variable: { name: id, scope: environment }
`;
  const files = { 'opencollection.yml': 'opencollection: "1.0.0"\n', 'up.yml': text };
  const { collection } = importFiles(files);
  const [request] = collection.requests;
  const opened = draft.toDraft(request);
  assert.deepEqual(opened.parts.map(({ value }) => value), ['images/a.jpg', 'images/b.jpg']);
  assert.equal(opened.actions[0].variable.name, 'id');
  assert.equal(yamlOf({ ...collection, requests: [save(request, {})] }, 'up.yml'), text);
  // Saved by a version that didn't know about these fields
  const { multipart: _multipart, actions: _actions, graphql: _graphql, ...older } = request;
  assert.equal(yamlOf({ ...collection, requests: [older] }, 'up.yml'), text);
  assert.equal(draft.toDraft(older).bodyType, 'multipart');
  const edited = yamlOf({ ...collection, requests: [save(request, { parts: opened.parts.slice(0, 1), actions: [] })] }, 'up.yml');
  assert.match(edited, /description: Both sides/);
  assert.doesNotMatch(edited, /b\.jpg|actions|set-variable/);
});

const sendIt = (data, options = {}) => send.sendRequest({ method: 'POST', url: `${base}/echo`, headers: {}, auth: { type: 'none' }, body: '', ...data }, { environments: [], activeEnvironment: '', ...options });

test('a form sends the chosen files, and says which ones are gone', async () => {
  const parts = [{ name: 'name', type: 'text', value: 'Tote' }, { name: 'photo', type: 'file', value: ['tote.jpg'] }];
  received.length = 0;
  const missing = await sendIt({ multipart: parts }, { filesOf: 'tab-1' });
  assert.match(missing.response.error.message, /Choose tote\.jpg again/);
  assert.equal(received.length, 0);
  files.chooseFile('tab-1', 'tote.jpg', new File(['the bytes'], 'tote.jpg', { type: 'image/jpeg' }));
  files.moveFiles('tab-1', 'saved-1');
  await sendIt({ multipart: parts }, { filesOf: 'saved-1' });
  assert.match(received[0].headers['content-type'], /^multipart\/form-data; boundary=/);
  assert.match(received[0].body, /name="name"\r\n\r\nTote\r\n/);
  assert.match(received[0].body, /name="photo"; filename="tote\.jpg"\r\nContent-Type: image\/jpeg\r\n\r\nthe bytes/);
});

test('values are saved from a response, used by the next request, and a missing one is named', async () => {
  const action = (name, expression, scope) => ({ type: 'set-variable', phase: 'after-response', selector: { expression, method: 'jsonq' }, variable: { name, scope } });
  const login = await sendIt({ url: `${base}/login`, headers: { 'Content-Type': 'application/json' }, body: '{"password":"pw-1"}', actions: [action('token', 'res.body.token', 'runtime'), action('kept', 'res.body.token', 'environment')] });
  assert.deepEqual([login.saved, login.forEnvironment], [{ token: 't-1', kept: 't-1' }, ['kept']]);
  const next = { method: 'GET', url: `${base}/x`, auth: { type: 'bearer', token: '{{token}}' } };
  assert.equal((await sendIt(next)).response.error.variable, 'token');
  received.length = 0;
  await sendIt(next, { saved: login.saved });
  assert.equal(received[0].headers.authorization, 'Bearer t-1');

  const environment = { name: 'dev', variables: [{ key: 'a', value: '', enabled: false, isSecret: true }] };
  assert.deepEqual(variables.withValues(environment, { a: 'x', b: { c: 1 } }, true).variables, [{ key: 'a', value: 'x', enabled: true, isSecret: true }, { key: 'b', value: '{"c":1}', enabled: true, isSecret: true }]);
  const place = { collection: { id: 'c', name: 'Shop', variables: [{ key: 'a', enabled: true }] }, environments: [{ name: 'dev', variables: [{ key: 'a', enabled: true }, { key: 'b', enabled: true }] }], inUse: 'dev', saved: {} };
  assert.deepEqual(['a', 'b', 'c'].map((name) => variables.originOf(name, place)), ['comes from Shop', 'comes from dev', undefined]);
  assert.match(variables.originOf('a', { ...place, saved: { a: { by: 'Sign in', at: 0 } } }), /^was saved by Sign in at .*, for dev$/);
});

test('a request on its way can be cancelled', async () => {
  const controller = new AbortController();
  const start = performance.now();
  const sent = sendIt({ method: 'GET', url: `${base}/slow` }, { signal: controller.signal });
  setTimeout(() => controller.abort(), 20);
  assert.equal(await sent, null);
  assert.ok(performance.now() - start < 150);
});

test('a preview fills in variables, hides secrets and sends nothing', async () => {
  received.length = 0;
  const environments = [{ name: 'dev', variables: [{ key: 'host', value: base, enabled: true }, { key: 'key', value: 's 1/2', enabled: true, isSecret: true }] }];
  const options = { environments, activeEnvironment: 'dev' };
  const request = { method: 'GET', url: '{{host}}/x?key={{key}}', headers: {}, auth: { type: 'bearer', token: '{{key}}' }, body: '' };
  const { url, headers } = await send.previewRequest(request, options);
  assert.match(url, /\/x\?key=\u2022+$/);
  assert.match(headers.authorization, /^Bearer \u2022+$/);
  assert.equal((await send.previewRequest({ ...request, url: '{{gone}}/x' }, options)).error, 'Unknown variable {{gone}}');
  const partly = await send.previewRequest({ ...request, auth: { type: 'bearer', token: '{{gone}}' } }, options);
  assert.match(partly.url, /\/x\?key=/);
  assert.equal(partly.error, 'Unknown variable {{gone}}');
  const auth = { type: 'oauth2', flow: 'client_credentials', accessTokenUrl: '{{host}}/token' };
  assert.equal((await send.previewRequest({ ...request, auth }, options)).oauth.accessTokenUrl, `${base}/token`);
  assert.equal(received.length, 0);
});

test('OAuth gets one token for several requests, renews it, and explains a refusal', async () => {
  // Node 20 and 22 have no locks
  if (!globalThis.navigator?.locks) Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: { request: (_name, run) => run() } } });
  const auth = { type: 'oauth2', flow: 'client_credentials', accessTokenUrl: `${base}/token`, credentials: { clientId: 'app', clientSecret: 's-1' }, scope: 'read' };
  received.length = 0;
  const all = await Promise.all([1, 2, 3].map(() => sendIt({ auth })));
  assert.ok(all.every(({ response }) => response.status));
  const tokens = received.filter(({ url }) => url === '/token');
  assert.equal(tokens.length, 1);
  assert.equal(tokens[0].body, 'grant_type=client_credentials&scope=read');
  assert.ok(received.filter(({ url }) => url === '/echo').every(({ headers }) => headers.authorization === 'Bearer client_credentials-1'));
  // The first one ends after a second, which is too soon to use it again
  await sendIt({ auth });
  assert.equal(received.at(-1).headers.authorization, 'Bearer refresh_token-2');
  const refused = await sendIt({ auth: { ...auth, credentials: { clientId: 'app', clientSecret: 'wrong' }, scope: 'other' } });
  assert.equal(refused.response.error.message, 'The token address gave no token: invalid_client');
  assert.equal((await sendIt({ auth: { ...auth, flow: 'authorization_code' } })).response.error.title, 'Not sent');
  await oauth.forgetToken(auth);
  assert.deepEqual(backup.toBackup({ collections: [{ id: 'c', name: 'C', requests: [{ auth }] }], oauthTokens: { x: { access: 'secret' } } }), { collections: [{ id: 'c', name: 'C', requests: [{ auth: { ...auth, credentials: { clientId: 'app', clientSecret: '' } } }] }] });
});

test('a value in JSON knows its path, and a server\'s complaint finds its place in the body', () => {
  const text = JSON.stringify({ id: 7, 'first-name': 'Ada', items: [{ sku: 'A' }, { sku: 'B', qty: 0 }], none: null }, null, 2);
  const at = (found) => { const { path, value } = jsonTree.valueAt(text, text.indexOf(found) + 1); return [assertions.expressionOf(path), value]; };
  assert.deepEqual(at('7'), ['res.body.id', 7]);
  assert.deepEqual(at('"Ada"'), ["res.body['first-name']", 'Ada']);
  assert.deepEqual(at('"B"'), ['res.body.items[1].sku', 'B']);
  assert.deepEqual(at('null'), ['res.body.none', null]);
  assert.equal(jsonTree.valueAt(text, text.indexOf('"sku"') + 2), null);

  const place = text.indexOf('0');
  const found = (response) => jsonTree.complaints(text, JSON.stringify(response)).map(({ from, message }) => [from === place ? 'qty' : text.slice(from, from + 5), message]);
  assert.deepEqual(found({ error: 'Validation failed', field: 'items[1].qty', message: 'Must be at least 1' }), [['qty', 'Must be at least 1']]);
  assert.deepEqual(found({ detail: [{ loc: ['body', 'items', 1, 'qty'], msg: 'too small' }] }), [['qty', 'too small']]);
  assert.deepEqual(found({ errors: [{ source: { pointer: '/items/1/qty' }, title: 'Too small' }] }), [['qty', 'Too small']]);
  assert.deepEqual(found({ errors: { 'first-name': ['is taken'], other: ['x'] } }), [['"Ada"', 'is taken']]);
  assert.deepEqual(found({ message: 'items is wrong', id: 'id' }), []);
  assert.deepEqual(jsonTree.complaints(text, 'not JSON'), []);
});

test('commands with a form are read and written', () => {
  const { method, bodyType, parts } = curl.fromCurl(`curl https://a.test -F name=Tote -F 'photo=@/tmp/a b.jpg;type=image/jpeg' --form-string 'raw=@x'`);
  assert.deepEqual([method, bodyType], ['POST', 'multipart']);
  assert.deepEqual(parts.map(({ name, type, value, contentType }) => [name, type, value, contentType]), [['name', 'text', 'Tote', undefined], ['photo', 'file', 'a b.jpg', 'image/jpeg'], ['raw', 'text', '@x', undefined]]);
  const request = { method: 'POST', url: 'https://a.test', headers: {}, auth: { type: 'none' }, body: '' };
  assert.match(curl.toCurl({ ...request, multipart: [{ name: 'a', type: 'file', value: ['b.jpg'] }, { name: 'c', type: 'text', value: '@d' }] }), /-F 'a=@b\.jpg' \\\n {2}--form-string 'c=@d'$/);
  assert.match(curl.toCurl({ ...request, graphql: { query: '{ a }', variables: '' } }), /--data-raw '\{"query":"\{ a \}","variables":\{\}\}'$/);
});

test('the history gets what was sent, without secrets and credentials', async () => {
  received.length = 0;
  const environments = [{ name: 'dev', variables: [{ key: 'host', value: base, enabled: true }, { key: 'pin', value: 's 1/2', enabled: true, isSecret: true }] }];
  const data = { method: 'POST', url: '{{host}}/x?q={{word}}&access_token=typed-1&pin={{pin}}', headers: { 'Content-Type': 'application/json', 'X-Api-Key': 'typed-2', 'X-Pin': '{{pin}}' }, auth: { type: 'bearer', token: 'typed-3' }, body: '{"word":"{{word}}","pin":"{{pin}}"}' };
  const options = { environments, activeEnvironment: 'dev', saved: { word: 'a b' } };
  const dots = '\u2022'.repeat(8);
  assert.deepEqual(await send.describeSent(data, options), {
    url: `${base}/x?q=a%20b&access_token=${dots}&pin=${dots}`,
    headers: { 'content-type': 'application/json', 'x-api-key': dots, 'x-pin': dots, authorization: `Bearer ${dots}` },
    body: `{"word":"a b","pin":"${dots}"}`,
  });
  // Values saved from a response, or typed when one was missing, are secret by their variable or their name
  const words = { ...data, url: '{{host}}/{{word}}/{{pin}}/{{userToken}}', headers: {}, auth: { type: 'none' }, body: '' };
  assert.equal((await send.describeSent(words, { ...options, saved: { word: 'w', pin: 'typed-6', userToken: 'typed-7' } })).url, `${base}/w/${dots}/${dots}`);
  // An API key keeps its secret under whatever name it has, also when the collection sets it
  const key = { ...data, url: '{{host}}/x', headers: {}, body: '' };
  assert.equal((await send.describeSent({ ...key, auth: { type: 'apikey', key: 'customer', value: 'typed-4', placement: 'query' } }, options)).url, `${base}/x?customer=${dots}`);
  const collection = { id: 'c', name: 'C', requests: [{ id: 'r', name: 'R' }], file: { path: 'opencollection.yml', text: 'opencollection: "1.0.0"\nrequest:\n  auth: { type: apikey, key: X-Customer, value: typed-5, placement: header }\n' } };
  assert.deepEqual((await send.describeSent({ ...key, auth: { type: 'inherit' } }, { ...options, collection, requestId: 'r' })).headers, { 'x-customer': dots });
  assert.equal(await send.describeSent({ ...key, url: '{{gone}}' }, options), undefined);
  assert.equal(received.length, 0);
});

test('a past request is explained next to what is saved and sent around it', () => {
  const request = { method: 'GET', url: '{{host}}/a?x=1&y=2', headers: { Accept: 'a', Old: '1' }, auth: { type: 'none' }, body: '' };
  assert.deepEqual(past.changesSince(request, { ...request, name: 'A' }), []);
  assert.deepEqual(past.changesSince(request, { ...request, method: 'POST', url: '{{host}}/b?x=9&z=3', headers: { accept: 'b', 'X-Trace': 'on' }, auth: { type: 'inherit' }, body: '{}' }), [
    'uses POST', 'has another address', 'has a new parameter, z', 'no longer has the parameter y', 'has another value for the parameter x',
    'has a new header, X-Trace', 'no longer has the header Old', 'has another value for the header accept', 'has other auth', 'has another body',
  ]);
  const item = (day, time, more = {}) => ({ request, environment: 'dev', timestamp: `2026-12-${String(day).padStart(2, '0')}T10:00:00.000Z`, response: { status: 200, time }, ...more });
  const all = [item(20, 100), item(19, 300), item(18, 200), item(10, 5), item(19, 1, { environment: 'prod' }), item(21, 1)];
  assert.deepEqual(past.habitOf(all[0], all), { count: 3, low: 100, high: 300 });
  assert.equal(past.habitOf(all[3], all), null);
  assert.deepEqual(past.habitOf(item(20, 1), [900, 10, 20, 30, 40, 50, 60, 70].map((time) => item(20, time))), { count: 8, low: 30, high: 60 });
});

test('differences between two responses are put in words', () => {
  const words = (before, after) => past.jsonChanges(before, after).map((change) => past.wordsFor(change).join(' '));
  assert.deepEqual(words({ status: 'pending', total: 84, items: [{ qty: 1 }], old: 1, note: '' }, { status: 'paid', total: 84, items: [{ qty: 2 }], new: { a: 1 }, note: null }), [
    'status went from pending to paid', 'items[0].qty went from 1 to 2', 'old is gone', 'note went from nothing to null', 'new is new',
  ]);
  assert.deepEqual(words({ list: [1], a: { b: 1 } }, { list: [1, 2, 3], a: [1] }), ['list has 3 instead of 1', 'a is different']);
  assert.deepEqual(words([1], [1]), []);
  assert.deepEqual(words('a', 'b'), ['The body went from a to b']);
  const rows = past.compareHeaders({ Date: 'x', etag: '1', same: 'a' }, { date: 'y', ETag: '2', same: 'a', 'set-cookie': ['a', 'b'] });
  assert.deepEqual(rows.filter(({ isChanged }) => isChanged), [{ name: 'etag', before: '1', after: '2', isChanged: true }, { name: 'set-cookie', before: undefined, after: 'a, b', isChanged: true }]);
});

/** A collection made here, with a folder in a folder */
const madeHere = () => ({
  id: 'c', name: 'Store', variables: [{ key: 'host', value: base, enabled: true }], defaults: { auth: { type: 'bearer', token: 'typed-1' }, headers: [{ name: 'X-All', value: '1' }, { name: '', value: 'x' }] }, assertions: [{ expression: 'res.status', operator: 'lt', value: '500' }],
  requests: [
    { id: 'in', name: 'Sign in', method: 'POST', url: '{{host}}/login', auth: { type: 'none' }, actions: [{ type: 'set-variable', phase: 'after-response', selector: { expression: 'res.body.token', method: 'jsonq' }, variable: { name: 'token', scope: 'runtime' } }] },
    { id: 'f', type: 'folder', name: 'Orders', folders: [], variables: [{ key: 'pin', value: 'pw-1', enabled: true, isSecret: true }, { key: 'kind', value: 'outer', enabled: true }], assertions: [{ expression: 'res.responseTime', operator: 'lt', value: '9000' }], requests: [
      { id: 'one', name: 'One', method: 'GET', url: '{{host}}/{{kind}}/{{pin}}', auth: { type: 'inherit' } },
      { id: 'g', type: 'folder', name: 'Refunds', folders: [], variables: [{ key: 'kind', value: 'inner', enabled: true }], defaults: { auth: { type: 'apikey', key: 'X-Key', value: 'typed-2', placement: 'header' }, headers: [{ name: 'X-All', value: '2' }, { name: 'X-Off', value: '3', disabled: true }] }, requests: [
        { id: 'two', name: 'Two', method: 'GET', url: '{{host}}/{{kind}}/{{pin}}', auth: { type: 'inherit' } },
      ] },
    ] },
  ],
});

test('a request gets the auth, headers, variables and checks of its folders and collection', async () => {
  const collection = stored(madeHere());
  received.length = 0;
  const run = new runner.CollectionRunner(collection);
  const results = await run.runAll(project.allRequests(collection));
  assert.deepEqual(received.map(({ url, headers }) => [url, headers.authorization, headers['x-key'], headers['x-all'], headers['x-off']]), [
    ['/login', undefined, undefined, '1', undefined], ['/outer/pw-1', 'Bearer typed-1', undefined, '1', undefined], ['/inner/pw-1', undefined, 'typed-2', '2', undefined],
  ]);
  assert.deepEqual(results.map(({ assertions }) => assertions.map(({ type }) => type)), [['res.status'], ['res.status', 'res.responseTime'], ['res.status', 'res.responseTime']]);

  // One request alone doesn't get the checks, and its preview hides the secret of a folder
  const { response } = await send.sendRequest(draft.toRequest(draft.toDraft(findRequest(collection, 'Two'))), { collection, requestId: 'two', environments: [], activeEnvironment: '' });
  assert.deepEqual([response.status, response.assertions], [200, []]);
  const preview = await send.previewRequest(draft.toRequest(draft.toDraft(findRequest(collection, 'Two'))), { collection, requestId: 'two', environments: [], activeEnvironment: '' });
  assert.equal(preview.url, `${base}/inner/${'\u2022'.repeat(8)}`);
  // A folder can be tried without a request of it
  const tried = await send.previewRequest({ method: 'GET', url: 'https://a.test/{{kind}}', headers: {}, auth: { type: 'inherit' } }, { collection, folderId: 'g', environments: [], activeEnvironment: '' });
  assert.deepEqual([tried.url, tried.headers['x-key'], tried.headers.authorization], ['https://a.test/inner', 'typed-2', undefined]);
});

test('settings of folders and collections are written to their files, without credentials and secrets', () => {
  const collection = madeHere();
  const { collection: safe, typed } = project.withoutTypedCredentials(collection);
  assert.deepEqual(typed, ['Store', 'Refunds']);
  const { files } = project.collectionToFiles(safe);
  assert.doesNotMatch(JSON.stringify(files) + postman.exportAsJSON(safe), /typed-|pw-1/);
  const read = project.filesToCollection(files, () => String(Math.random()));
  assert.deepEqual(project.collectionToFiles(read.collection).files, files);
  const [outer, inner] = project.allFolders(read.collection).map(project.defaultsOf);
  assert.deepEqual(project.defaultsOf(read.collection), { auth: { type: 'bearer', token: '' }, headers: [{ name: 'X-All', value: '1' }], variables: [{ key: 'host', value: base, enabled: true }], settings: {} });
  assert.deepEqual([outer.auth, outer.variables], [{ type: 'none' }, [{ key: 'pin', value: '', enabled: true, isSecret: true }, { key: 'kind', value: 'outer', enabled: true }]]);
  assert.deepEqual([inner.auth.type, inner.headers], ['apikey', [{ name: 'X-All', value: '2' }, { name: 'X-Off', value: '3', disabled: true }]]);

  // As secret variables they are shared by name
  const named = project.withSecretVariables(collection);
  assert.deepEqual(project.withoutTypedCredentials(named).typed, []);
  assert.deepEqual([named.defaults.auth.token, project.allFolders(named)[1].defaults.auth.value], ['{{store_token}}', '{{refunds_key}}']);
  assert.deepEqual(named.variables.slice(1), [{ key: 'store_token', value: 'typed-1', enabled: true, isSecret: true }, { key: 'refunds_key', value: 'typed-2', enabled: true, isSecret: true }]);

  // An edit to an imported file keeps the rest of it
  const { collection: imported } = importSample();
  const file = imported.file.text;
  const edited = { ...imported, defaults: { headers: [...project.defaultsOf(imported).headers, { name: 'X-New', value: '1' }] } };
  const next = project.collectionToFiles(edited).files['opencollection.yml'];
  assert.notEqual(next, file);
  for (const line of file.split('\n').filter((text) => text.trim())) assert.ok(next.includes(line), line);
});

test('a suite made here keeps its requests when they are renamed, moved or copied', () => {
  let collection = madeHere();
  const names = (path) => suites.suitesOf(stored(collection)).get(path).requests.map(({ name }) => name);
  let path;
  ({ collection, path } = suites.saveSuite(collection, undefined, { name: 'Smoke test', onFailure: 'stop', requests: [{ id: 'two' }, { id: 'in' }] }));
  assert.equal(path, 'suites/smoke-test.suite.yaml');
  collection = project.changeItems(collection, (item) => [item.id === 'two' ? { ...item, name: 'Refund' } : item.id === 'g' ? { ...item, name: 'Returns' } : item]);
  assert.deepEqual(names(path), ['Refund', 'Sign in']);
  collection = project.moveItem(collection, 'two', 'c', 'inside');
  collection = project.addItem(collection, 'c', { id: 'new', name: 'Two', method: 'GET', url: 'https://a.test', auth: { type: 'none' } });
  collection = project.addItem(collection, 'f', { ...findRequest(collection, 'Refund'), id: 'copy', name: 'Copy' });
  assert.deepEqual(names(path), ['Refund', 'Sign in']);

  // The copy is a request of its own, and an edit keeps what it doesn't change
  collection.otherFiles[path] = `# why\n${collection.otherFiles[path]}`;
  ({ collection } = suites.saveSuite(collection, path, { name: 'Smoke test', description: 'All of it', environment: 'dev', onFailure: 'continue', requests: [{ id: 'copy' }, { id: 'two' }, { id: 'new' }, { id: 'copy' }] }));
  assert.deepEqual(names(path), ['Copy', 'Refund', 'Two', 'Copy']);
  assert.match(collection.otherFiles[path], /^# why/);
  const { info } = suites.suitesOf(collection).get(path);
  assert.deepEqual([info.info.description, info.environment, info.onFailure], ['All of it', 'dev', 'continue']);
  // Another one with the same name gets its own file, and it can be removed
  const second = suites.saveSuite(collection, undefined, { name: 'Smoke Test', onFailure: 'stop', requests: [{ id: 'in' }] });
  assert.equal(second.path, 'suites/smoke-test-2.suite.yaml');
  assert.deepEqual([...suites.suitesOf(suites.removeSuite(second.collection, path)).keys()], [second.path]);
  // What is written is a valid project
  const { files } = project.collectionToFiles(collection);
  assert.deepEqual(readProject(files).suites.get(path).steps.map(({ request }) => !!files[request]), [true, true, true, true]);
});

test('the values a collection needs are found where they come from', () => {
  const collection = stored(madeHere());
  const environments = [{ name: 'dev', variables: [{ key: 'token', value: '', enabled: true }, { key: 'host', value: 'https://dev.test/{{port}}', enabled: true }] }];
  const places = { collection, environments, inUse: 'dev', saved: {} };
  const list = (requests, more = {}) => variables.needsOf(collection, requests, { ...places, ...more }).map(({ name, found, saver }) => [name, found?.value, found?.from, saver?.name]);
  assert.deepEqual(list(project.allRequests(collection)), [['host', base, 'Store', undefined], ['kind', 'outer', 'Orders', undefined], ['pin', 'pw-1', 'Orders', undefined]]);
  assert.equal(variables.originOf('kind', places, 'two'), 'comes from Refunds');
  collection.defaults.auth.token = '{{token}}';
  delete collection.variables;
  assert.deepEqual(list([findRequest(collection, 'One')]), [['host', 'https://dev.test/{{port}}', 'dev', undefined], ['kind', 'outer', 'Orders', undefined], ['pin', 'pw-1', 'Orders', undefined], ['token', undefined, undefined, 'Sign in'], ['port', undefined, undefined, undefined]]);
  assert.deepEqual(list([findRequest(collection, 'One')], { saved: { token: { value: 't', by: 'Sign in', at: 1 } } })[3], ['token', 't', 'Sign in', 'Sign in']);
});

test('a file is described before it is imported', async () => {
  const { collection } = suites.saveSuite(madeHere(), undefined, { name: 'Smoke', onFailure: 'stop', requests: [{ id: 'two' }] });
  const { files } = project.collectionToFiles(collection, [{ name: 'Dev', variables: [{ key: 'token', value: 'x', enabled: true }], project: 'c', file: { path: 'environments/dev.yml', text: '' } }]);
  const zipped = await importing.readIncoming(new File([zip.zipProject('store', files)], 'store.zip'), []);
  assert.deepEqual([zipped.kind, zipped.leftOut, zipped.notShown], ['PingPong or OpenCollection project', [], []]);
  assert.deepEqual(importing.contentsOf(zipped), [['3 requests in 2 folders'], ['4 variables', '1 is secret'], ['Auth', 'Bearer token for the collection, API key for Refunds'], ['1 suite', 'Smoke'], ['1 environment', 'dev']]);
  const json = await importing.readIncoming(new File([postman.exportAsJSON(collection)], 'store.json'), []);
  assert.equal(json.kind, 'Postman collection');
  await assert.rejects(importing.readIncoming(new File(['{}'], 'x.json'), []));
});

test('a collection is updated from a file and keeps its ids, secrets and typed credentials', async () => {
  const current = stored(suites.saveSuite(madeHere(), undefined, { name: 'Smoke', onFailure: 'stop', requests: [{ id: 'two' }] }).collection);
  current.environment = 'Staging';
  findRequest(current, 'One').headers = { Cookie: 'typed-3' };
  const { files } = project.collectionToFiles(project.withoutTypedCredentials(current).collection, [{ name: 'Staging', variables: [{ key: 'host', value: 'x', enabled: true }] }]);
  const incomingFrom = (changed) => ({ kind: 'PingPong or OpenCollection project', leftOut: [], ...project.filesToCollection(changed, () => String(Math.random())) });
  const environments = [{ name: 'Staging', variables: [] }];

  // The same file changes nothing
  const none = importing.updateFrom(current, incomingFrom(files), environments);
  assert.deepEqual([none.added, none.changed, none.removed, none.environments], [[], [], [], { added: [], changed: [] }]);
  assert.deepEqual(project.allRequests(none.collection).map(({ id }) => id), ['in', 'one', 'two']);
  assert.equal(none.collection.environment, 'Staging');
  assert.deepEqual([none.collection, ...project.allFolders(none.collection)].map((node) => project.defaultsOf(node).auth), [{ type: 'bearer', token: 'typed-1' }, { type: 'none' }, { type: 'apikey', key: 'X-Key', value: 'typed-2', placement: 'header' }]);
  assert.equal(project.allFolders(none.collection)[0].variables[0].value, 'pw-1');
  assert.equal(findRequest(none.collection, 'One').headers.Cookie, 'typed-3');
  // A file has the checks of the collection in each request. They stay with the collection, until one of them is changed there.
  const checks = ({ collection: all }) => [all, ...project.allRequests(all)].map(({ assertions }) => assertions?.length ?? 0);
  assert.deepEqual(checks(none), [1, 0, 0, 0]);
  findRequest(current, 'Two').assertions = [{ expression: 'size', operator: 'lt', value: '9' }];
  assert.deepEqual(checks(importing.updateFrom(current, incomingFrom(files), environments)), [1, 0, 0, 1]);
  const split = importing.updateFrom(current, incomingFrom({ ...files, 'sign-in.yml': files['sign-in.yml'].replace('"500"', '"400"') }), environments);
  assert.deepEqual([split.changed, checks(split)], [['Sign in', 'Orders / One', 'Orders / Refunds / Two'], [0, 1, 2, 3]]);

  const { 'orders/one.yml': one, ...rest } = files;
  const next = importing.updateFrom(none.collection, incomingFrom({
    ...rest, 'sign-in.yml': files['sign-in.yml'].replace('/login', '/session'), 'new.yml': one.replace('name: One', 'name: New'),
    'environments/ci.yml': 'name: ci\nvariables:\n  - { name: pin, secret: true }\n', 'suites/smoke.suite.yaml': files['suites/smoke.suite.yaml'].replace('Smoke', 'Smoke again'),
  }), environments);
  assert.deepEqual([next.added, next.changed, next.removed], [['New'], ['Sign in', 'Suite Smoke again'], ['Orders / One']]);
  assert.deepEqual(next.environments.added.map(({ name, project: owner }) => [name, owner]), [['Store / ci', 'c']]);
  const [ci] = next.environments.added;
  ci.variables[0].value = 'pw-2';
  const again = importing.updateFrom(next.collection, incomingFrom({ ...rest, 'environments/ci.yml': 'name: ci\nvariables:\n  - { name: pin, secret: true }\n  - { name: b, value: "1" }\n' }), [...environments, ci]);
  assert.deepEqual(again.environments.changed[0].variables.map(({ value }) => value), ['pw-2', '1']);

  // Postman has no checks, saved values or suites, so the ones here stay
  const { collection: incoming } = postman.importFromJSON(postman.exportAsJSON(project.withoutTypedCredentials(current).collection).replace('/login', '/session'));
  const { collection: merged, changed, added, removed } = importing.updateFrom(current, { kind: 'Postman collection', collection: incoming, environments: [], leftOut: [], notShown: [] }, environments);
  assert.deepEqual([added, removed, changed.includes('Sign in')], [[], [], true]);
  assert.equal(findRequest(merged, 'Sign in').url, '{{host}}/session');
  assert.deepEqual([findRequest(merged, 'Sign in').actions.length, merged.assertions.length, suites.suitesOf(merged).size, merged.defaults.auth.token], [1, 1, 1, 'typed-1']);
});

test('the example runs from beginning to end, and becomes a valid project', async () => {
  let count = 0;
  const collection = stored(example.exampleCollection(() => `id-${count++}`));
  const { files } = project.collectionToFiles(collection);
  assert.deepEqual([...readProject(files).problems], []);
  const [{ requests, path }] = [...suites.suitesOf(collection).values()];
  assert.deepEqual([path, requests.map(({ name }) => name)], ['suites/follow-an-order.suite.yaml', ['List orders', 'Get order', 'Get customer']]);

  // The way LeMock answers
  const shop = createHttpServer(({ url }, response) => {
    const [, what, id] = url.split(/[/?]/);
    const item = (number) => ({ id: number, name: 'Tote', price: 9.5, status: 'Shipped', customer_id: 720 });
    response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(url.includes('limit') ? { data: [item(what === 'orders' ? 7 : 7637)] } : item(Number(id))));
  });
  await new Promise((resolve) => shop.listen(0, '127.0.0.1', resolve));
  collection.variables[0].value = `http://127.0.0.1:${shop.address().port}`;
  const results = await new runner.CollectionRunner(collection).runAll(project.allRequests(collection));
  shop.close();
  assert.deepEqual(results.map(({ requestName, passed, assertions: all }) => [requestName, passed, all.length]), [['List products', true, 2], ['Get product', true, 3], ['List orders', true, 2], ['Get order', true, 3], ['Get customer', true, 2]]);
});

test('changes that would be lost are listed, without tokens', () => {
  const request = (more = {}) => ({ name: 'Create order', draft: draft.toDraft({ method: 'POST', url: '{{host}}/orders?a=1&a=2', headers: { 'Content-Type': 'application/json', Authorization: 'typed-1' }, auth: { type: 'none' }, body: '{\n  "sku": "T",\n  "qty": 1\n}', assertions: [{ expression: 'res.status', operator: 'eq', value: '201' }], actions: [], ...more }) });
  assert.deepEqual(changes.changesIn(request(), request()), []);
  const next = request({
    method: 'PUT', url: '{{host}}/orders/1?a=1&a=3&b=4', headers: { 'Content-Type': 'application/json', Authorization: 'typed-2', 'X-Trace': 'on' }, auth: { type: 'bearer', token: 'typed-3' }, body: '{\n  "sku": "T",\n  "qty": 0\n}',
    assertions: [{ expression: 'res.status', operator: 'eq', value: '200' }], actions: [{ type: 'set-variable', phase: 'after-response', selector: { expression: 'res.body.id', method: 'jsonq' }, variable: { name: 'id', scope: 'runtime' } }],
    requestSettings: { ...project.DEFAULT_SETTINGS, timeout: 5000, followRedirects: false },
  });
  const list = changes.changesIn(request(), { ...next, name: 'Change order' });
  assert.deepEqual(list.map(({ what, before, after }) => [what, before, after]), [
    ['Name', 'Create order', 'Change order'], ['Method', 'POST', 'PUT'], ['Address', '{{host}}/orders', '{{host}}/orders/1'], ['Parameter', 'a: 2', 'a: 3'], ['Parameter', undefined, 'b: 4'],
    ['Auth', 'No auth', 'Bearer token'], ['Header', `Authorization: ${'\u2022'.repeat(8)}`, 'Authorization: another value'], ['Header', undefined, 'X-Trace: on'], ['Body, line 3', '"qty": 1', '"qty": 0'],
    ['Check', 'Status is 201', undefined], ['Check', undefined, 'Status is 200'], ['Saved value', undefined, 'id: res.body.id'], ['Timeout', 'Not set', '5 seconds'], ['Follow redirects', 'Not set', 'No'],
  ]);
  assert.doesNotMatch(JSON.stringify(list), /typed-/);
  // The same type of auth with other values says no more than that
  assert.deepEqual(changes.changesIn(request({ auth: { type: 'bearer', token: 'a' } }), request({ auth: { type: 'bearer', token: 'b' } })), [{ what: 'Auth', before: 'Bearer token', after: 'Bearer token, changed' }]);
  assert.deepEqual(changes.changesIn(request({ body: '' }), request({ body: 'a\nb' })).map(({ what }) => what), ['Body, line 1', 'Body, line 2']);
});

test('the search marks what it found, and knows every variable', () => {
  const marked = (text, words) => search.piecesOf(text, search.wordsIn(words)).map(({ text: piece, isMatch }) => (isMatch ? `[${piece}]` : piece)).join('');
  assert.deepEqual([marked('Create order', 'ORDER'), marked('/v1/orders/1042', 'v1 order'), marked('banana', 'ana'), marked('abc', 'ab bc'), marked('abc', ''), marked('\u0130x', 'x')], ['Create [order]', '/[v1]/[order]s/1042', 'b[anana]', '[abc]', 'abc', '\u0130x']);
  assert.ok(search.hasWords(['get', 'store'], 'GET', 'Order', 'Store API'));
  const environments = [{ name: 'Local', variables: [{ key: 'host', value: 'a', enabled: true }, { key: 'only', value: 'x', enabled: true }] }, { name: 'Staging', variables: [{ key: 'host', value: 'b', enabled: true }, { key: 'pin', value: 'pw-1', enabled: true, isSecret: true }] }];
  const found = search.variablesFor([stored(madeHere())], environments, 'Staging', () => ({ order_id: { value: 1043, by: 'Create order', at: 1 }, token: { value: 't-1', by: 'Sign in', at: 1 } }));
  const dots = '\u2022'.repeat(8);
  assert.deepEqual(found.map(({ name, detail, folderId }) => [name, detail, folderId]), [
    ['order_id', '1043, saved by Create order', undefined], ['token', `${dots}, saved by Sign in`, undefined], ['host', 'b, in Staging', undefined], ['pin', `${dots}, in Staging`, undefined],
    ['host', `${base}, in Store`, undefined], ['pin', `${dots}, in Orders`, 'f'], ['kind', 'outer, in Orders', 'f'], ['kind', 'inner, in Refunds', 'g'], ['only', 'x, in Local', undefined],
  ]);
});

test('storage is measured by what takes it', () => {
  const kept = { history: 'aaaa', collections: 'bb', openTabs: 'c', 'handoff_1': 'c', environments: 'd', themeMode: 'e' };
  assert.deepEqual(storageUse.useOf(kept, (key) => kept[key].length), { used: 10, parts: [{ name: 'History', size: 4 }, { name: 'Collections', size: 2 }, { name: 'Open tabs', size: 2 }, { name: 'Everything else', size: 2 }] });
});

test('a request waits as long as its folder says, unless it says so itself', async () => {
  const collection = madeHere();
  const [, orders] = collection.requests;
  const [one, refunds] = orders.requests;
  collection.defaults.settings = { timeout: 9000, followRedirects: false };
  orders.defaults = { settings: { timeout: 5000 } };
  const sent = async (all = collection) => Object.fromEntries(await Promise.all(project.allRequests(all).map(async (request) => {
    const { outgoing } = await new runner.CollectionRunner(stored(all)).prepare(request);
    return [request.name, [outgoing.timeout, outgoing.followRedirects]];
  })));
  assert.deepEqual(await sent(), { 'Sign in': [9000, false], One: [5000, false], Two: [5000, false] });
  assert.deepEqual(project.sendingAround(collection, 'two'), { timeout: { value: 5000, from: 'Orders' }, followRedirects: { value: false, from: 'Store' } });
  assert.deepEqual(project.sendingAround(undefined), { timeout: { value: 30000 }, followRedirects: { value: true } });

  // The value of the default counts too, once a request sets it itself
  one.requestSettings = project.withSending(project.DEFAULT_SETTINGS, { timeout: 30000, followRedirects: true });
  refunds.requests[0].requestSettings = project.withSending(project.DEFAULT_SETTINGS, { timeout: 0 });
  assert.deepEqual(await sent(), { 'Sign in': [9000, false], One: [30000, true], Two: [0, false] });
  const { files } = project.collectionToFiles(project.withoutTypedCredentials(collection).collection);
  assert.match(files['orders/one.yml'], /settings:\n +timeout: 30000\n +followRedirects: true/);
  assert.match(files['opencollection.yml'], /settings:\n +http:\n +timeout: 9000\n +followRedirects: false/);
  assert.doesNotMatch(files['sign-in.yml'], /settings/);
  const read = project.filesToCollection(files, () => String(Math.random())).collection;
  assert.deepEqual(project.collectionToFiles(read).files, files);
  // Secret values aren't in a file
  const [folder] = project.allFolders(read);
  folder.variables = project.defaultsOf(folder).variables.map((variable) => (variable.isSecret ? { ...variable, value: 'pw-1' } : variable));
  assert.deepEqual(await sent(read), await sent());

  // Taking one back leaves it to what is around the request again
  const own = findRequest(read, 'One');
  own.requestSettings = project.withSending(project.settingsOf(own), { followRedirects: true });
  assert.doesNotMatch(project.collectionToFiles(read).files['orders/one.yml'], /timeout/);
  read.defaults = { settings: { followRedirects: false } };
  assert.doesNotMatch(project.collectionToFiles(read).files['opencollection.yml'], /timeout/);
});

test('a project saved by an older version keeps the settings in its files', () => {
  const file = (settings) => `info:\n  name: Old\n  type: http\nhttp:\n  method: GET\n  url: https://a.test\nsettings:\n${settings}`;
  const files = { 'opencollection.yml': 'opencollection: "1.0.0"\ninfo:\n  name: Old\n', 'a.yml': file('  timeout: 30000\n  followRedirects: true\n'), 'b.yml': file('  timeout: 0\n  encodeUrl: true\n') };
  const { collection } = project.filesToCollection(files, () => String(Math.random()));
  // They didn't say which settings are a request's own
  for (const request of collection.requests) delete request.requestSettings.own;
  assert.deepEqual(project.collectionToFiles(stored(collection)).files, files);
  assert.deepEqual(draft.toDraft(collection.requests[0]).settings.own, ['timeout', 'followRedirects']);
  const [first] = collection.requests;
  Object.assign(first, stored(draft.toRequest(draft.toDraft(first))));
  assert.deepEqual(project.collectionToFiles(collection).files, files);
});

test('a request is recognized in the history however it was stored', () => {
  const request = draft.toRequest(draft.toDraft({ method: 'POST', url: 'https://a.test?a=1', headers: { 'X-B': '1', Accept: 'x' }, auth: { type: 'basic', username: 'a', password: 'b' }, body: '{"a":1}' }));
  const sorted = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort().map(([key, item]) => [key, sorted(item)])) : value);
  const { own: _own, ...older } = request.requestSettings;
  assert.ok(draft.hasSameContent(stored(sorted({ ...request, requestSettings: older })), request));
  for (const change of [{ body: '{"a":2}' }, { url: 'https://a.test?a=2' }, { headers: { Accept: 'x' } }, { method: 'PUT' }]) assert.ok(!draft.hasSameContent({ ...request, ...change }, request));
});
