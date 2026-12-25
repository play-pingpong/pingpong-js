// Runs the web app's storage in a pretend browser with IndexedDB, together with data of an older version.
import 'fake-indexeddb/auto';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

/** Like the real one, its names are its own properties */
class OldStorage {
  getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; }
  removeItem(key) { delete this[key]; }
}
let vite, databaseStorage, storage;

before(async () => {
  // An open channel would keep this test from ending
  globalThis.BroadcastChannel = class extends BroadcastChannel { constructor(name) { super(name); this.unref(); } };
  Object.defineProperty(globalThis, 'localStorage', { value: new OldStorage(), configurable: true });
  Object.assign(localStorage, {
    pingpong_local_collections: '[{"id":"c1"}]', pingpong_local_themeMode: '"dark"', pingpong_sync_recentHistory: '[1]', pingpong_local_odd: 'not json',
    'pwa-install-dismissed': 'true',
  });
  vite = await createServer({ root: fileURLToPath(new URL('..', import.meta.url)), configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: 'custom' });
  ({ databaseStorage } = await vite.ssrLoadModule('/utils/database.ts'));
  storage = databaseStorage();
});
after(() => vite.close());

test('data of older versions moves over, and only once it is saved', async () => {
  assert.deepEqual(await storage.get(null), { collections: [{ id: 'c1' }], themeMode: 'dark', odd: 'not json' });
  assert.deepEqual(await storage.get(null, 'sync'), { recentHistory: [1] });
  assert.deepEqual(Object.keys(localStorage), ['pwa-install-dismissed']);

  // A page of the older version was still open, and saved something afterwards
  await storage.set({ collections: [{ id: 'c1' }, { id: 'c2' }] });
  Object.assign(localStorage, { pingpong_local_collections: '[]', pingpong_local_runs: '[7]' });
  assert.deepEqual(await databaseStorage().get(['collections', 'runs']), { collections: [{ id: 'c1' }, { id: 'c2' }], runs: [7] });
  assert.deepEqual(Object.keys(localStorage), ['pwa-install-dismissed']);
});

test('it reads, saves and deletes like the storage of an extension', async () => {
  await storage.clear();
  await storage.set({ a: { n: 1 }, b: null });
  assert.deepEqual([await storage.get('a'), await storage.get('x'), await storage.get(['a', 'x', 'b']), await storage.get({ a: 0, x: 5 })], [{ a: { n: 1 } }, {}, { a: { n: 1 }, b: null }, { a: { n: 1 }, x: 5 }]);
  await storage.remove(['a', 'x']);
  assert.deepEqual(await storage.get(null), { b: null });
  assert.deepEqual(await storage.get(null, 'sync'), { recentHistory: [1] });
  await storage.clear('sync');
  assert.deepEqual([await storage.get(null, 'sync'), await storage.get(null)], [{}, { b: null }]);
});

test('every page hears about changes, once', async () => {
  const other = databaseStorage();
  const heard = [];
  const stop = [storage.onChanged((changes) => heard.push(['this', changes])), other.onChanged((changes) => heard.push(['other', changes]), 'local'), other.onChanged(() => heard.push('wrong area'), 'sync')];
  await storage.set({ a: 1 });
  await new Promise((resolve) => setTimeout(resolve, 50));
  await storage.clear();
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(heard, [['this', { a: { newValue: 1 } }], ['other', { a: { newValue: 1 } }], ['this', { a: { newValue: undefined }, b: { newValue: undefined } }], ['other', { a: { newValue: undefined }, b: { newValue: undefined } }]]);
  stop.forEach((end) => end());
});

test('a change that can not be saved is an error, and changes nothing', async () => {
  await storage.set({ a: 1 });
  await assert.rejects(storage.set({ a: 2, b: () => {} }), { name: 'DataCloneError' });
  assert.deepEqual(await storage.get('a'), { a: 1 });
});
