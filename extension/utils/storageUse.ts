import { storage } from './database';

export interface StorageUse { used: number; parts: { name: string; size: number }[] }

const PARTS: [string, RegExp][] = [['History', /^history$/], ['Collections', /^collections$/], ['Open tabs', /^(openTabs|handoff_)/], ['Earlier runs', /^runs$/]];

/** How much of the browser's storage is taken, and by what */
export function useOf(stored: Record<string, unknown>, sizeOf: (key: string) => number): StorageUse {
  const sizes = new Map<string, number>();
  let used = 0;
  for (const key of Object.keys(stored)) {
    const name = PARTS.find(([, pattern]) => pattern.test(key))?.[0] ?? 'Everything else';
    const size = sizeOf(key);
    used += size;
    sizes.set(name, (sizes.get(name) ?? 0) + size);
  }
  return { used, parts: [...PARTS.map(([name]) => name), 'Everything else'].flatMap((name) => (sizes.get(name) ? [{ name, size: sizes.get(name)! }] : [])) };
}

export async function measureStorage(): Promise<StorageUse> {
  const stored = await storage.get(null);
  const bytes = new TextEncoder();
  return useOf(stored, (key) => key.length + bytes.encode(JSON.stringify(stored[key])).length);
}
