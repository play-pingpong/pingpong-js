import type { ResponseData } from './draft';
import { FIRST_WORKSPACE } from './workspace';

// Chrome gives an extension 10 MB for everything it stores, and a website gets half of that
const MOST_CHARACTERS = 4_000_000;
const MOST_IN_BODY = 1_000_000;

/** Leaves out a body so large that a few of them would push everything else out of the history */
export const withoutLargeBody = (response: ResponseData): ResponseData =>
  response.body.length + (response.base64?.length ?? 0) > MOST_IN_BODY ? { ...response, body: '', base64: undefined, isBodyLeftOut: true } : response;

/** Lets go of the oldest requests: past `maxItems` in each workspace, and past what storage has room for in all of them */
export function trimHistory<T extends { workspace?: string }>(newestFirst: T[], maxItems: number): T[] {
  const counts: Record<string, number> = {};
  let size = 0;
  return newestFirst.filter((item) => {
    const workspace = item.workspace ?? FIRST_WORKSPACE.id;
    counts[workspace] = (counts[workspace] ?? 0) + 1;
    if (counts[workspace] > maxItems) return false;
    const length = JSON.stringify(item).length;
    if (size + length > MOST_CHARACTERS) return false;
    size += length;
    return true;
  });
}
