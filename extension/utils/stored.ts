import platformAPI from './platformAPI';

/** Changes a stored value, one page at a time. `change` gets what is stored now, so pages don't overwrite each other. */
export async function updateStored<T>(key: string, fallback: T, change: (value: T) => T): Promise<T> {
  let value!: T;
  await navigator.locks.request(`stored:${key}`, async () => {
    value = change((await platformAPI.storage.get(key))[key] ?? fallback);
    await platformAPI.storage.set({ [key]: value });
  });
  return value;
}
