// The main entry has to work in frontends without any setup. Builds a page and a web worker with the usual bundlers,
// as someone who just installed the package would, and runs them in Chrome.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { setTimeout as pause } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

const own = fileURLToPath(new URL('..', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'pingpong-fetch-'));
const file = (name) => join(folder, name);
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((path) => path && existsSync(path));

before(() => {
  mkdirSync(file('node_modules/@pingpong-js'), { recursive: true });
  symlinkSync(own, file('node_modules/@pingpong-js/fetch'));
  const work = `import pingpong, { HttpClient, withAuth, withLogging } from '@pingpong-js/fetch';
const run = async () => {
  const client = new HttpClient({ baseURL: location.origin, timeout: 5000 });
  client.onRequest(withAuth(() => 'token'));
  const [got, sent, late] = await Promise.all([client.get('/api'), pingpong.post(location.origin + '/api', { a: 1 }), client.get('/late', { timeout: 100 })]);
  return [got.data.auth, sent.data.body, late.statusText, typeof withLogging].join(' ');
};`;
  writeFileSync(file('page.js'), `${work}\nrun().then((text) => report('page', text), (error) => report('page', 'FAILED ' + error.message));`);
  writeFileSync(file('worker.js'), `${work}\nrun().then(postMessage, (error) => postMessage('FAILED ' + error.message));`);
});
// Chrome's helpers write into the profile for a moment after it ended. `maxRetries` doesn't delete files that are new since the first try.
after(async () => {
  for (let tries = 1; ; tries++) {
    try {
      return rmSync(folder, { recursive: true, force: true });
    } catch (error) {
      if (tries === 50) throw error;
      await pause(100);
    }
  }
});

// Each writes page.js and worker.js into its own folder. No plugins or aliases, except that Rollup can't find packages without one.
const names = ['page', 'worker'];
const bundlers = {
  esbuild: async (out) => {
    const { build } = await import('esbuild');
    await build({ entryPoints: names.map((name) => file(`${name}.js`)), bundle: true, outdir: out, logLevel: 'error', platform: 'browser' });
  },
  rollup: async (out) => {
    const { rollup } = await import('rollup');
    const { default: nodeResolve } = await import('@rollup/plugin-node-resolve');
    for (const name of names) {
      const warnings = [];
      const bundle = await rollup({ input: file(`${name}.js`), plugins: [nodeResolve({ browser: true })], onwarn: ({ message }) => warnings.push(message) });
      await bundle.write({ file: join(out, `${name}.js`), format: 'iife', inlineDynamicImports: true });
      assert.deepEqual(warnings, []);
    }
  },
  vite: async (out) => {
    const { build } = await import('vite');
    for (const name of names) {
      const warnings = [];
      await build({
        root: folder, configFile: false, logLevel: 'silent',
        build: { outDir: out, emptyOutDir: false, rollupOptions: { input: file(`${name}.js`), onwarn: ({ message }) => { warnings.push(message); }, output: { entryFileNames: '[name].js', format: 'iife' } } },
      });
      assert.deepEqual(warnings, []);
    }
  },
  webpack: async (out) => {
    const { default: webpack } = await import('webpack');
    const stats = await new Promise((resolve, reject) => {
      webpack({ mode: 'production', context: folder, entry: { page: './page.js', worker: './worker.js' }, output: { path: out } }, (error, result) => (error ? reject(error) : resolve(result)));
    });
    const { errors, warnings } = stats.toJson({ all: false, errors: true, warnings: true });
    assert.deepEqual([...errors, ...warnings].map(({ message }) => message), []);
  },
};

for (const [name, build] of Object.entries(bundlers)) {
  test(`${name} builds it without any setup`, async () => {
    const out = file(name);
    await build(out);
    for (const part of names) assert.doesNotMatch(readFileSync(join(out, `${part}.js`), 'utf8'), /undici|node:/);
  });
}

test('what they built runs in a browser, in a page and in a worker', { skip: !CHROME && !process.env.CI && 'there is no Chrome here' }, async () => {
  assert.ok(CHROME, 'CI needs Chrome for this');
  const results = {};
  let finish;
  const finished = new Promise((resolve) => { finish = resolve; });
  const server = createServer(async (request, response) => {
    const { pathname, searchParams } = new URL(request.url, 'http://x');
    if (pathname === '/late') return void setTimeout(() => response.end('{}'), 2000);
    if (pathname === '/api') {
      let body = '';
      for await (const chunk of request) body += chunk;
      return response.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ auth: request.headers.authorization, body }));
    }
    if (pathname === '/report') {
      results[searchParams.get('from')] = searchParams.get('text');
      if (Object.keys(results).length === 2 * Object.keys(bundlers).length) finish();
      return response.end();
    }
    if (pathname.endsWith('.js') && existsSync(file(pathname))) return response.writeHead(200, { 'content-type': 'text/javascript' }).end(readFileSync(file(pathname)));
    const report = (name) => `const report = (part, text) => fetch('/report?' + new URLSearchParams({ from: '${name} ' + part, text }));`;
    response.writeHead(200, { 'content-type': 'text/html' }).end(pathname !== '/' ? `<!doctype html><script>${report(pathname.slice(1))}</script><script src="${pathname}/page.js"></script><script>
      const worker = new Worker('${pathname}/worker.js');
      worker.onmessage = ({ data }) => report('worker', data);
      worker.onerror = ({ message }) => report('worker', 'FAILED ' + message);
    </script>` : `<!doctype html>${Object.keys(bundlers).map((name) => `<iframe src="/${name}"></iframe>`).join('')}`);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const chrome = spawn(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu', '--no-first-run', `--user-data-dir=${file('profile')}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
  const ended = new Promise((resolve) => chrome.on('exit', resolve));
  await Promise.race([finished, ended, new Promise((resolve) => { setTimeout(resolve, 20_000).unref(); })]);
  chrome.kill();
  await ended;
  server.closeAllConnections();
  server.close();
  assert.deepEqual(results, Object.fromEntries(Object.keys(bundlers).flatMap((name) => names.map((part) => [`${name} ${part}`, 'Bearer token {"a":1} Timeout function']))));
});
