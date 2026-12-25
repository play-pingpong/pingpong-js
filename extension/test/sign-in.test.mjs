// Signs in like the web app, with a pretend window for the page of the server.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

let vite, signIn, page, hasFocus;
before(async () => {
  globalThis.location = { origin: 'https://www.playpingpong.app', pathname: '/table/' };
  globalThis.document = { hasFocus: () => hasFocus };
  globalThis.window = { open: () => page };
  vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  signIn = await vite.ssrLoadModule('/utils/signIn.ts');
});
after(() => vite.close());

const comeBack = (search) => {
  const channel = new BroadcastChannel('pingpong-sign-in');
  channel.postMessage(search);
  channel.close();
};

test('the window goes to the server and comes back with the code', async () => {
  page = { location: {}, closed: false };
  signIn.openSignInWindow();
  const back = signIn.signInAt('https://id.test/authorize?x=1', 'mine');
  assert.equal(page.location.href, 'https://id.test/authorize?x=1');
  // From another tab that signs in at the same time
  comeBack('?code=wrong&state=other');
  comeBack('?code=c1&state=mine');
  assert.equal(await back, 'https://www.playpingpong.app/table/signed-in?code=c1&state=mine');
});

test('a window that was closed or blocked ends the sign-in', async () => {
  // It only looks closed as long as someone is in it
  page = { location: {}, closed: true };
  hasFocus = false;
  let isOver = false;
  const back = signIn.signInAt('https://id.test/', 's').finally(() => { isOver = true; });
  back.catch(() => {});
  await new Promise((resolve) => setTimeout(resolve, 1300));
  assert.equal(isOver, false);
  hasFocus = true;
  await assert.rejects(back, /window was closed/);

  page = null;
  await assert.rejects(signIn.signInAt('https://id.test/', 's'), /blocked the window/);
});
