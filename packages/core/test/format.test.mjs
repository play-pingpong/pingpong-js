// Runs the shared cases in /format/cases, which every PingPong client has to pass.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { readProject, readWorkspace, runSuite, startRun, updateFile } from '../dist/index.js';
import { checkAssertion } from '../dist/format/assertions.js';
import { fillVariables, parseResponse, readValue, UNREADABLE } from '../dist/format/values.js';

const cases = fileURLToPath(new URL('../../../format/cases/', import.meta.url));
const load = (name) => JSON.parse(readFileSync(cases + name, 'utf8'));
const variablesFrom = (values = {}, literal = {}) =>
  new Map([
    ...Object.entries(values).map(([name, value]) => [name, { value }]),
    ...Object.entries(literal).map(([name, value]) => [name, { value, literal: true }]),
  ]);

function readFolder(folder, prefix = '') {
  return Object.assign({}, ...readdirSync(folder + prefix).map((name) => {
    const path = prefix + name;
    return statSync(folder + path).isDirectory() ? readFolder(folder, `${path}/`) : { [path]: readFileSync(folder + path, 'utf8') };
  }));
}

/** JSON is valid YAML, so objects can stand in for files */
const projectFrom = (files) => readProject(Object.fromEntries(Object.entries(files).map(([path, data]) => [path, JSON.stringify(data)])));
const suiteFor = (...requests) => ({ pingpong: '1.0', info: { name: 'Test' }, steps: requests.map((request) => ({ request })) });

for (const group of load('assertions.json').groups) {
  test(`assertions: ${group.name}`, () => {
    const response = parseResponse(group.response, 12);
    for (const [expression, operator, value, expected] of group.checks) {
      let actual;
      try {
        actual = checkAssertion({ expression, operator, value: value ?? undefined }, response, variablesFrom(group.variables)) ? 'pass' : 'fail';
      } catch (error) {
        assert.equal(error.name, 'FormatError', error.stack);
        actual = 'error';
      }
      assert.equal(actual, expected, `${expression} ${operator} ${value}`);
    }
  });
}

test('variables are filled in', () => {
  const { variables, literal, checks } = load('variables.json').fill;
  for (const [text, format, expected] of checks) {
    const fill = () => {
      const filled = fillVariables(text, variablesFrom(variables, literal));
      if (format === 'json') JSON.parse(filled);
      return filled;
    };
    if (expected.error) assert.throws(fill, undefined, text);
    else assert.equal(fill(), expected);
  }
  assert.throws(() => fillVariables('{{a}}', variablesFrom({ a: '{{b}}', b: '{{a}}' })), /refers back to itself/);
});

test('values are extracted', () => {
  const { response, checks } = load('variables.json').extract;
  for (const [expression, expected] of checks) {
    const read = () => {
      const value = readValue(expression, parseResponse(response, 12));
      if (value === undefined || value === UNREADABLE) throw new Error('missing');
      return value;
    };
    if (expected?.error) assert.throws(read, undefined, expression);
    else assert.deepEqual(read(), expected);
  }
});

for (const { name, workspace, collection, environment, folder, request, sends, error } of load('requests.json').cases) {
  test(`requests: ${name}`, async () => {
    const project = projectFrom({
      'opencollection.yml': { opencollection: '1.0.0', request: collection },
      'a/folder.yml': { request: folder },
      'a/request.yml': request,
      'one.suite.yaml': suiteFor('a/request.yml'),
      ...(environment && { 'environments/own.yml': environment }),
    });
    const sent = [];
    const run = () => runSuite(project, 'one.suite.yaml', {
      send: async (outgoing) => (sent.push(outgoing), { status: 200, headers: {}, body: '' }),
      readFile: async (file) => new Blob([file]),
      ...(environment && { environment: 'own' }),
      ...(workspace && { workspace: { environment: workspace } }),
    });
    if (error && workspace) {
      await assert.rejects(run);
      return assert.deepEqual(sent, []);
    }
    const result = await run();
    if (error) {
      assert.equal(result.steps[0].outcome, 'error');
      assert.deepEqual(sent, []);
      return;
    }
    assert.equal(result.steps[0].error, undefined);
    const { headers = {}, form, ...rest } = sends;
    if (form) {
      const parts = await Promise.all([...sent[0].body].map(async ([name, value]) => [name, typeof value === 'string' ? value : { name: value.name, content: await value.text() }]));
      assert.deepEqual(parts, form);
    }
    for (const [key, value] of Object.entries(rest)) assert.equal(sent[0][key], value, key);
    for (const [key, value] of Object.entries(headers)) assert.equal(sent[0].headers[key] ?? null, value, key);
  });
}

for (const { name, files, reads, error } of load('workspaces.json').cases) {
  test(`workspaces: ${name}`, () => {
    const read = () => readWorkspace(Object.fromEntries(Object.entries(files).map(([path, data]) => [path, JSON.stringify(data)])));
    if (error) return assert.throws(read);
    const workspace = read();
    assert.deepEqual(
      {
        name: workspace.name,
        collections: [...workspace.collections].map(([path, { name, project }]) => ({
          path, name, requests: [...project.requests.keys()], environments: [...project.environments.keys()],
        })),
        environments: [...workspace.environments.keys()],
        problems: [...workspace.problems.keys()],
      },
      reads
    );
  });
}

const { project: folder, secrets, exchanges, runs } = load('runs.json');
runs.forEach((run, index) => {
  test(`runs: ${run.suite} (${index + 1})`, async () => {
    const project = readProject(readFolder(`${cases}${folder}/`));
    assert.deepEqual([...project.problems], []);
    const expected = run.sends.map((name) => exchanges[name]);
    const sent = [];
    const result = await runSuite(project, run.suite, {
      secrets: run.secrets ?? secrets,
      send: async (outgoing) => (sent.push(outgoing), expected[sent.length - 1].response),
    });
    assert.equal(sent.length, expected.length);
    expected.forEach(({ request }, step) => {
      const { method, url, headers, body } = sent[step];
      const listed = Object.fromEntries(Object.keys(request.headers).map((name) => [name, headers[name]]));
      assert.deepEqual({ method, url, headers: listed, body }, { body: undefined, ...request });
    });
    const steps = result.steps.map(({ responseTime, error, status, assertions, ...step }) => (step.outcome === 'error' ? step : { ...step, ...(status !== undefined && { status, assertions }) }));
    assert.deepEqual({ ...result, steps }, run.result);
  });
});

test('a server can\'t read a secret by answering with its variable name', async () => {
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0' },
    'environments/dev.yml': { name: 'dev', variables: [{ name: 'password', secret: true }] },
    'first.yml': {
      http: { method: 'GET', url: 'https://a.test/' },
      runtime: { actions: [{ type: 'set-variable', phase: 'after-response', selector: { expression: 'res.body', method: 'jsonq' }, variable: { name: 'answer', scope: 'runtime' } }] },
    },
    'second.yml': { http: { method: 'POST', url: 'https://a.test/', body: { type: 'text', data: '{{answer}}' } } },
    'one.suite.yaml': suiteFor('first.yml', 'second.yml'),
  });
  const bodies = [];
  await runSuite(project, 'one.suite.yaml', {
    environment: 'dev',
    secrets: { password: 'pw-1' },
    send: async ({ body }) => (bodies.push(body), { status: 200, headers: {}, body: '{{password}}' }),
  });
  assert.deepEqual(bodies, [undefined, '{{password}}']);
});

test('a secret of the collection gets its value from the client, and an environment can still change it', async () => {
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0', request: { variables: [{ name: 'token', secret: true }] } },
    'environments/dev.yml': { name: 'dev', variables: [{ name: 'token', value: 'from-dev' }] },
    'first.yml': { http: { method: 'GET', url: 'https://a.test/{{token}}' } },
    'one.suite.yaml': suiteFor('first.yml'),
  });
  const urls = [];
  const send = async ({ url }) => (urls.push(url), { status: 200, headers: {}, body: '' });
  await runSuite(project, 'one.suite.yaml', { collectionSecrets: { token: 'pw-1' }, send });
  await runSuite(project, 'one.suite.yaml', { collectionSecrets: { token: 'pw-1' }, environment: 'dev', send });
  assert.equal((await runSuite(project, 'one.suite.yaml', { send })).steps[0].error, 'Secret {{token}} has no value');
  assert.deepEqual(urls, ['https://a.test/pw-1', 'https://a.test/from-dev']);
});

test('a secret of a folder gets its value from the client, and the closest folder comes first', async () => {
  const folder = (variables) => ({ info: { name: 'F' }, request: { variables } });
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0', request: { variables: [{ name: 'key', value: 'open' }] } },
    'a/folder.yml': folder([{ name: 'key', secret: true }]),
    'a/b/folder.yml': folder([{ name: 'key', secret: true }]),
    'a/one.yml': { http: { method: 'GET', url: 'https://a.test/{{key}}' } },
    'a/b/two.yml': { http: { method: 'GET', url: 'https://a.test/{{key}}' } },
  });
  const urls = [];
  const run = startRun(project, { folderSecrets: { 'a/folder.yml': { key: 'pw-1' }, 'a/b/folder.yml': { key: 'pw-2' } }, send: async ({ url }) => (urls.push(url), { status: 200, headers: {}, body: '' }) });
  await run('a/one.yml');
  await run('a/b/two.yml');
  assert.deepEqual(urls, ['https://a.test/pw-1', 'https://a.test/pw-2']);
});

test('a token is asked for with the variables filled in, and only when the rest of the request is right', async () => {
  const auth = { type: 'oauth2', flow: 'client_credentials', accessTokenUrl: '{{id_url}}/token', credentials: { clientId: 'app', clientSecret: '{{secret}}' } };
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0', request: { auth, variables: [{ name: 'id_url', value: 'https://id.test' }, { name: 'secret', secret: true }] } },
    'header.yml': { http: { method: 'GET', url: 'https://a.test/', auth: 'inherit' } },
    'query.yml': { http: { method: 'GET', url: 'https://a.test/', auth: { ...auth, tokenConfig: { placement: { query: 'access_token' } } } } },
    'wrong.yml': { http: { method: 'GET', url: '{{unknown}}', auth: 'inherit' } },
    'scheme.yml': { http: { method: 'GET', url: 'https://a.test/', auth: { ...auth, tokenConfig: { placement: { header: 'Token' } } } } },
    'name.yml': { http: { method: 'GET', url: 'https://a.test/', auth: { ...auth, tokenConfig: { placement: { header: 'Authorization' } } } } },
  });
  const asked = [];
  const sent = [];
  const options = { collectionSecrets: { secret: 'pw-1' }, send: async (request) => (sent.push(request), { status: 200, headers: {}, body: '' }) };
  const run = startRun(project, { ...options, getToken: async (filled) => (asked.push(filled), 't 1') });
  await run('header.yml');
  await run('query.yml');
  assert.equal((await run('wrong.yml')).error, 'Unknown variable {{unknown}}');
  assert.deepEqual([asked.length, asked[0].accessTokenUrl, asked[0].credentials.clientSecret], [2, 'https://id.test/token', 'pw-1']);
  assert.deepEqual([sent[0].headers.authorization, sent[1].url], ['Bearer t 1', 'https://a.test/?access_token=t%201']);
  await run('scheme.yml');
  await run('name.yml');
  assert.deepEqual(sent.slice(2).map(({ headers }) => headers.authorization), ['Token t 1', 'Bearer t 1']);
  assert.equal((await startRun(project, options)('header.yml')).error, 'Unsupported auth: oauth2');
});

test('values saved before a run count as extracted, and files need a client that can read them', async () => {
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0', request: { variables: [{ name: 'id', value: 'from-collection' }] } },
    'get.yml': { http: { method: 'GET', url: 'https://a.test/{{id}}' }, runtime: { actions: [{ type: 'set-variable', phase: 'after-response', selector: { expression: 'res.body.next', method: 'jsonq' }, variable: { name: 'id', scope: 'environment' } }] } },
    'file.yml': { http: { method: 'POST', url: 'https://a.test/', body: { type: 'multipart-form', data: [{ name: 'a', type: 'file', value: 'a.txt' }] } } },
  });
  const urls = [];
  const run = startRun(project, { saved: { id: 7 }, send: async ({ url }) => (urls.push(url), { status: 200, headers: {}, body: '{"next":"{{id}}"}' }) });
  assert.deepEqual((await run('get.yml')).extracted, ['id']);
  await run('get.yml');
  assert.deepEqual(urls, ['https://a.test/7', 'https://a.test/%7B%7Bid%7D%7D']);
  assert.equal((await run('file.yml')).error, 'Files are not supported here');
});

test('a value that is missing from a response is an error, and the checks still say what was wrong', async () => {
  const save = (name, field) => ({ type: 'set-variable', phase: 'after-response', selector: { expression: `res.body.${field}`, method: 'jsonq' }, variable: { name, scope: 'runtime' } });
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0' },
    'first.yml': { http: { method: 'GET', url: 'https://a.test/' }, runtime: { actions: [save('id', 'id'), save('later', 'error')], assertions: [{ expression: 'res.status', operator: 'eq', value: '201' }, { expression: 'res.body.error', operator: 'eq', value: '{{id}}' }] } },
    'second.yml': { http: { method: 'GET', url: 'https://a.test/{{later}}' } },
  });
  const run = startRun(project, { send: async () => ({ status: 422, headers: {}, body: '{"error":"sold out"}' }) });
  const { responseTime, ...step } = await run('first.yml');
  assert.deepEqual(step, { request: 'first.yml', outcome: 'error', error: 'res.body.id is missing from the response (status 422)', status: 422, assertions: [{ expression: 'res.status', operator: 'eq', value: '201', passed: false }] });
  assert.equal((await run('second.yml')).error, 'Unknown variable {{later}}');
});

test('one broken file doesn\'t stop the others, and a failed call is an error', async () => {
  const project = readProject({
    'opencollection.yml': 'opencollection: "1.0.0"',
    'broken.yml': 'http: [',
    'fine.yml': 'http: { method: GET, url: "https://a.test/" }',
    'bad.suite.yaml': 'pingpong: "1.0"\ninfo: { name: Bad }\nsteps: [{ request: ../secret.yml }]',
    'one.suite.yaml': 'pingpong: "1.0"\ninfo: { name: One }\nonFailure: continue\nsteps: [{ request: broken.yml }, { request: gone.yml }, { request: fine.yml }]',
  });
  assert.deepEqual([...project.problems.keys()], ['broken.yml', 'bad.suite.yaml']);
  const { passed, steps } = await runSuite(project, 'one.suite.yaml', { send: async () => { throw new Error('no route'); } });
  assert.equal(passed, false);
  assert.deepEqual(steps.map(({ outcome }) => outcome), ['error', 'error', 'error']);
  assert.equal(steps[2].error, 'no route');
  await assert.rejects(runSuite(project, 'bad.suite.yaml', { send: async () => {} }), /inside the project/);
  await assert.rejects(runSuite(project, 'one.suite.yaml', { environment: 'gone', send: async () => {} }), /No environment named gone/);
});

test('requests in one run share extracted variables, and a new run starts without them', async () => {
  const project = projectFrom({
    'opencollection.yml': { opencollection: '1.0.0' },
    'first.yml': {
      http: { method: 'GET', url: 'https://a.test/' },
      runtime: { actions: [{ type: 'set-variable', phase: 'after-response', selector: { expression: 'res.body.id', method: 'jsonq' }, variable: { name: 'id', scope: 'runtime' } }] },
    },
    'second.yml': { http: { method: 'GET', url: 'https://a.test/{{id}}' } },
  });
  const urls = [];
  const options = { send: async ({ url }) => (urls.push(url), { status: 200, headers: {}, body: '{"id":7}' }) };
  const run = startRun(project, options);
  await run('first.yml');
  assert.equal((await run('second.yml')).outcome, 'passed');
  assert.equal((await startRun(project, options)('second.yml')).error, 'Unknown variable {{id}}');
  assert.deepEqual(urls, ['https://a.test/', 'https://a.test/7']);
  const result = await run('first.yml', async () => ({ status: 404, headers: {}, body: '{"id":8}' }));
  assert.equal(result.status, 404, 'one request can use its own send');
});

test('updating a file keeps everything else in it', () => {
  const text = '# Sign in\ninfo:\n  name: Login\n  tags: [auth] # used by CI\nhttp:\n  method: GET\n  url: "https://a.test/"\n';
  assert.equal(
    updateFile(text, [[['http', 'method'], 'POST'], [['runtime', 'assertions'], [{ expression: 'res.status', operator: 'eq', value: '200' }]], [['settings', 'timeout'], undefined]]),
    '# Sign in\ninfo:\n  name: Login\n  tags: [ auth ] # used by CI\nhttp:\n  method: POST\n  url: "https://a.test/"\nruntime:\n  assertions:\n    - expression: res.status\n      operator: eq\n      value: "200"\n'
  );
  assert.equal(updateFile('a: 1\nb: 2\n', [[['a'], undefined]]), 'b: 2\n');
  assert.equal(updateFile('', [[['info', 'name'], 'New']]), 'info:\n  name: New\n');
  assert.throws(() => updateFile('a: [', [[['a'], 1]]));
});
