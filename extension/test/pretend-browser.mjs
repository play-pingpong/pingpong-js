// What the app's storage needs of a browser
import 'fake-indexeddb/auto';

/** Like the real one, its names are its own properties */
class OldStorage {
  getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; }
  removeItem(key) { delete this[key]; }
}
Object.defineProperty(globalThis, 'localStorage', { value: new OldStorage(), configurable: true });
// An open channel would keep a test from ending
globalThis.BroadcastChannel = class extends BroadcastChannel { constructor(name) { super(name); this.unref(); } };
