import platformAPI from './platformAPI';

export interface StorageUse { /** What the browser allows. Firefox doesn't say. */ total?: number; used: number; parts: { name: string; size: number }[] }

const PARTS: [string, RegExp][] = [['History', /^history$/], ['Collections', /^collections$/], ['Open tabs', /^(openTabs|handoff_)/], ['Earlier runs', /^runs$/]];

/** How much of the browser's storage is taken, and by what */
export function useOf(stored: Record<string, unknown>, sizeOf: (key: string) => number, total?: number): StorageUse {
  const sizes = new Map<string, number>();
  let used = 0;
  for (const key of Object.keys(stored)) {
    const name = PARTS.find(([, pattern]) => pattern.test(key))?.[0] ?? 'Everything else';
    const size = sizeOf(key);
    used += size;
    sizes.set(name, (sizes.get(name) ?? 0) + size);
  }
  return { total, used, parts: [...PARTS.map(([name]) => name), 'Everything else'].flatMap((name) => (sizes.get(name) ? [{ name, size: sizes.get(name)! }] : [])) };
}

export async function measureStorage(): Promise<StorageUse> {
  const stored = await platformAPI.storage.get(null);
  const { browser, chrome } = globalThis as any;
  const isExtension = !!(browser ?? chrome)?.runtime?.id;
  const area = isExtension ? (browser ?? chrome).storage.local : undefined;
  // Extensions count bytes, and web pages count characters
  const bytes = new TextEncoder();
  const lengthOf = (key: string) => key.length + (isExtension ? bytes.encode(JSON.stringify(stored[key])).length : JSON.stringify(stored[key]).length);
  // The browser counts some characters as more than one
  const exact = area?.getBytesInUse ? new Map<string, number>(await Promise.all(Object.keys(stored).map(async (key) => [key, await area.getBytesInUse(key)] as [string, number]))) : undefined;
  return useOf(stored, (key) => exact?.get(key) ?? lengthOf(key), isExtension ? area.QUOTA_BYTES : 5 * 1024 * 1024);
}
