// Where the web app keeps its data. It works like the storage of an extension: names with values.
// localStorage was too small, because browsers give it 5 MB, and IndexedDB a good part of the disk.

/** Everything is in `local`. `sync` only has what older versions left there. */
type StorageArea = 'local' | 'sync';
type StorageChangeListener = (changes: Record<string, { newValue?: any }>) => void;
interface Storage {
  /** Without names it gives everything. An object has the names with what to give when there is nothing. */
  get(keys?: string | string[] | Record<string, any> | null, area?: StorageArea): Promise<Record<string, any>>;
  set(items: Record<string, any>, area?: StorageArea): Promise<void>;
  remove(keys: string | string[], area?: StorageArea): Promise<void>;
  clear(area?: StorageArea): Promise<void>;
  /** Also hears changes from other tabs. Gives a function that stops it. */
  onChanged(listener: StorageChangeListener, area?: StorageArea): () => void;
}

const AREAS: StorageArea[] = ['local', 'sync'];

const resultOf = <T>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
/** Once this is done, the changes are saved */
const endOf = (transaction: IDBTransaction) => new Promise<void>((resolve, reject) => {
  transaction.oncomplete = () => resolve();
  transaction.onabort = () => reject(transaction.error ?? new Error('The browser did not save it'));
});

async function openDatabase(onClose: () => void): Promise<IDBDatabase> {
  const request = indexedDB.open('pingpong', 1);
  request.onupgradeneeded = () => AREAS.forEach((area) => request.result.createObjectStore(area));
  const database = await resultOf(request);
  // For instance when someone clears the data of this site. The next use opens it again.
  database.onclose = onClose;
  // A later version of the app wants to change the database, and can't while this page has it open
  database.onversionchange = () => { database.close(); onClose(); };
  await takeOver(database);
  return database;
}

/** Moves what older versions of the web app kept in localStorage */
async function takeOver(database: IDBDatabase): Promise<void> {
  const old = Object.keys(localStorage).flatMap((key) => {
    const [, area, name] = /^pingpong_(local|sync)_(.+)$/.exec(key) ?? [];
    return name ? [{ key, area, name }] : [];
  });
  if (!old.length) return;
  const transaction = database.transaction(AREAS, 'readwrite');
  for (const { key, area, name } of old) {
    const text = localStorage.getItem(key);
    let value: unknown = text;
    try {
      value = JSON.parse(text!);
    } catch {
      // Kept as it is
    }
    // What is already in the database is newer. Without this, one name that is there would undo everything.
    transaction.objectStore(area).add(value, name).onerror = (event) => { event.preventDefault(); event.stopPropagation(); };
  }
  // Only then can the old copy go
  await endOf(transaction);
  old.forEach(({ key }) => localStorage.removeItem(key));
}

export function databaseStorage(): Storage {
  let database: Promise<IDBDatabase> | undefined;
  const open = () => (database ??= openDatabase(() => { database = undefined; }).catch((error) => {
    database = undefined;
    throw error;
  }));

  const listeners = new Set<{ listener: StorageChangeListener; area?: StorageArea }>();
  const tell = (values: Record<string, any>, names: string[], changed: StorageArea) => {
    const changes = Object.fromEntries(names.map((name) => [name, { newValue: values[name] }]));
    for (const { listener, area } of [...listeners]) if (!area || area === changed) listener(changes);
  };
  // Other tabs only hear what changed, and read it themselves
  const otherTabs = new BroadcastChannel('pingpong-storage');
  otherTabs.onmessage = ({ data: { names, area } }) => {
    if (listeners.size) storage.get(names, area).then((values) => tell(values, names, area), (error) => console.error('Failed to read a change from another tab:', error));
  };

  const change = async (area: StorageArea, names: string[] | null, work: (store: IDBObjectStore) => void, values: Record<string, any> = {}) => {
    const transaction = (await open()).transaction(area, 'readwrite');
    const store = transaction.objectStore(area);
    const all = names ?? store.getAllKeys();
    try {
      work(store);
    } catch (error) {
      // Otherwise what came before it would be saved
      transaction.abort();
      throw error;
    }
    await endOf(transaction);
    const changed = Array.isArray(all) ? all : all.result.map(String);
    tell(values, changed, area);
    otherTabs.postMessage({ names: changed, area });
  };

  const storage: Storage = {
    get: async (keys, area = 'local') => {
      const store = (await open()).transaction(area).objectStore(area);
      if (!keys) {
        const [names, values] = await Promise.all([resultOf(store.getAllKeys()), resultOf(store.getAll())]);
        return Object.fromEntries(names.map((name, i) => [name, values[i]]));
      }
      const defaults = typeof keys === 'object' && !Array.isArray(keys) ? keys : {};
      const names = typeof keys === 'string' ? [keys] : Array.isArray(keys) ? keys : Object.keys(keys);
      const found = await Promise.all(names.map(async (name) => [name, await resultOf(store.get(name))] as const));
      return { ...defaults, ...Object.fromEntries(found.filter(([, value]) => value !== undefined)) };
    },
    set: (items, area = 'local') => change(area, Object.keys(items), (store) => { for (const [name, value] of Object.entries(items)) store.put(value, name); }, items),
    remove: (keys, area = 'local') => change(area, [keys].flat(), (store) => { for (const name of [keys].flat()) store.delete(name); }),
    clear: (area = 'local') => change(area, null, (store) => { store.clear(); }),
    onChanged: (listener, area) => {
      const entry = { listener, area };
      listeners.add(entry);
      return () => { listeners.delete(entry); };
    },
  };
  return storage;
}

export const storage = databaseStorage();
