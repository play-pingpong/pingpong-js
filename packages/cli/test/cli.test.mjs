// Runs the built command against a local server. Each test has a home folder of its own, so nobody's real data is touched.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { chmodSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';

const CLI = fileURLToPath(new URL('../dist/index.js', import.meta.url));
// Nothing listens here
const DEAD = 'http://127.0.0.1:9';
let server, api, home, asked;

before(async () => {
  server = createServer((request, response) => {
    let body = '';
    request.setEncoding('latin1');
    request.on('data', (part) => (body += part));
    request.on('end', () => {
      asked.push({ method: request.method, url: request.url, token: request.headers.authorization, body });
      if (request.url === '/missing') response.statusCode = 404;
      response.setHeader('Content-Type', 'application/json');
      response.setHeader('Set-Cookie', 'visit=1');
      response.end(JSON.stringify({ id: 7, token: 'a=b==', user: { name: 'Ann' } }));
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  api = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  asked = [];
  home = mkdtempSync(join(tmpdir(), 'pingpong-'));
});

const pingpong = (...args) => new Promise((done) => {
  execFile(process.execPath, [CLI, ...args], { env: { ...process.env, HOME: home, USERPROFILE: home, NO_COLOR: '1' } }, (error, stdout, stderr) => done({ code: error?.code ?? 0, text: stdout + stderr }));
});
/** Runs commands that have to work */
const all = async (...commands) => { for (const command of commands) { const { code, text } = await pingpong(...command); assert.equal(code, 0, `${command.join(' ')}\n${text}`); } };

test('a value from one request of a collection is used in the next', async () => {
  await all(
    ['collection:create', 'shop', '--base-url', api],
    ['collection:add', 'shop', 'login', '-m', 'POST', '-u', '/login', '-e', 'token=$.token', 'uid=$.id'],
    ['collection:add', 'shop', 'profile', '-m', 'GET', '-u', '/users/{{uid}}', '-H', 'Authorization: Bearer {{token}}'],
    ['collection:run', 'shop'],
  );
  assert.deepEqual(asked.map(({ url, token }) => [url, token]), [['/login', undefined], ['/users/7', 'Bearer a=b==']]);
});

test('collections saved by older versions pass values on too', async () => {
  const file = join(home, 'old.json');
  writeFileSync(file, JSON.stringify({ name: 'old', baseURL: api, requests: [
    { id: '1', name: 'a', method: 'GET', url: '/a', extracts: ['uid=$.id'] },
    { id: '2', name: 'b', method: 'GET', url: '/b/{{uid}}' },
  ] }));
  await all(['collection:run', file, '--file'], ['collection:import', file], ['collection:run', 'old', '--load', '-n', '1', '-c', '1']);
  assert.deepEqual([...new Set(asked.map(({ url }) => url))], ['/a', '/b/7']);
});

test('the active environment is used, unless a command names another', async () => {
  await all(
    ['env:create', 'dev'], ['env:set', 'dev', 'BASE_URL', api], ['env:set', 'dev', 'who', 'dev'],
    ['env:create', 'prod'], ['env:set', 'prod', 'who', 'prod'],
    ['env:use', 'dev'], ['send', 'GET', '{{BASE_URL}}/{{who}}'],
    ['collection:create', 'c', '--base-url', api], ['collection:add', 'c', 'one', '-m', 'GET', '-u', '/{{who}}'],
    ['collection:run', 'c'], ['collection:run', 'c', '-e', 'prod'],
  );
  assert.deepEqual(asked.map(({ url }) => url), ['/dev', '/dev', '/prod']);
});

test('send keeps a value for the next command in the active environment', async () => {
  const none = await pingpong('send', 'GET', `${api}/login`, '-e', 'token=$.token');
  assert.match(none.text, /env:use/);
  await all(['env:create', 'dev'], ['env:use', 'dev'], ['send', 'GET', `${api}/login`, '-e', 'token=$.token'], ['send', 'GET', `${api}/me`, '-H', 'Authorization: Bearer {{token}}']);
  assert.equal(asked.at(-1).token, 'Bearer a=b==');
  // --no-save is for what shouldn't be written down
  await all(['send', 'GET', `${api}/login`, '-e', 'secret=$.token', '--no-save']);
  assert.equal((await pingpong('env:get', 'dev', 'secret')).code, 1);
});

test('a failure never exits with 0', async () => {
  await all(['collection:create', 'c', '--base-url', api], ['collection:create', 'dead', '--base-url', DEAD]);
  await all(['collection:add', 'c', 'unknown', '-m', 'GET', '-u', '/{{nobody}}'], ['collection:add', 'dead', 'x', '-m', 'GET', '-u', '/x']);
  const failing = [
    ['send', 'GET', DEAD], ['send', 'GET', DEAD, '-c', '2'], ['send', 'GET', `${api}/missing`, '-a', 'status == 200'], ['send', 'GET', `${api}/{{nobody}}`],
    ['send', 'GET', api, '-e', 'x=$.not.there'], ['send', 'GET', api, '-e', 'x'],
    ['collection:run', 'c'], ['collection:run', 'dead'], ['collection:run', 'nobody'], ['collection:run', 'c', '-e', 'nobody'], ['collection:run', 'nobody.json', '--file'],
    ['collection:add', 'c', 'y', '-m', 'GET', '-u', '/', '-e', 'x'],
    ['load', DEAD, '-n', '2', '-c', '2'], ['collection:run', 'dead', '--load', '-n', '1', '-c', '1'],
    ['env:use', 'nobody'], ['collection:export', 'nobody', join(home, 'x.json')],
  ];
  const results = await Promise.all(failing.map((command) => pingpong(...command)));
  assert.deepEqual(failing.filter((_, i) => results[i].code !== 1).map((command) => command.join(' ')), []);
});

test('an answer is a success, whatever its status, when nothing is checked', async () => {
  await all(['send', 'GET', `${api}/missing`], ['send', 'GET', api, '-a', 'status == 200', 'body.user.name == Ann'], ['load', api, '-n', '2', '-c', '2']);
});

test('files are read and written', async () => {
  const [body, out, results, history] = ['body.json', 'out.json', 'results.json', 'history.json'].map((name) => join(home, name));
  writeFileSync(body, '{"a":1}');
  await all(
    ['send', 'POST', api, '-d', `@${body}`],
    ['collection:create', 'c', '--base-url', api], ['collection:export', 'c', out],
    ['load', api, '-n', '1', '-c', '1', '-o', results], ['history', '--export', history],
  );
  assert.equal(asked[0].body, '{"a":1}');
  assert.equal(JSON.parse(readFileSync(out, 'utf8')).name, 'c');
  assert.equal(JSON.parse(readFileSync(results, 'utf8')).metrics.requests.failed, 0);
  assert.equal(JSON.parse(readFileSync(history, 'utf8')).length, 1);
});

test('uploaded files arrive as they are, and history keeps only their names', async () => {
  const picture = join(home, 'a=b.png');
  writeFileSync(picture, Buffer.from([0, 255, 10, 128]));
  await all(['send', 'POST', api, '-f', `photo=@${picture}`]);
  assert.match(asked[0].body, /name="photo"; filename="a=b\.png"\r\nContent-Type: image\/png\r\n\r\n\x00\xff\n\x80\r\n--/);
  const history = join(home, 'history.json');
  await all(['history', '--export', history]);
  const saved = readFileSync(history, 'utf8');
  assert.equal(JSON.parse(saved)[0].request.body, `photo=@${picture}`);
  assert.doesNotMatch(saved, /"Buffer"/);
});

test('nothing goes around a proxy', async () => {
  for (const more of [[], ['-c', '2']]) assert.equal((await pingpong('send', 'GET', api, '--proxy', DEAD, ...more)).code, 1);
  assert.deepEqual(asked, []);
});

test('only you can read what is saved, also what older versions saved', { skip: process.platform === 'win32' && 'Windows has no file modes' }, async () => {
  const folder = join(home, '.config', 'pingpong');
  const modes = () => Object.fromEntries(readdirSync(folder).map((name) => [name, (statSync(join(folder, name)).mode & 0o777).toString(8)]));
  await all(['env:create', 'dev'], ['collection:create', 'c'], ['send', 'GET', api]);
  const expected = Object.fromEntries(['collections', 'config', 'cookies', 'environments', 'history'].map((name) => [`${name}.json`, '600']));
  assert.deepEqual(modes(), expected);

  for (const name of readdirSync(folder)) chmodSync(join(folder, name), 0o666);
  await all(['env']);
  assert.deepEqual(modes(), expected, 'a command that only reads is enough');
  assert.match((await pingpong('env')).text, /dev/);
});
