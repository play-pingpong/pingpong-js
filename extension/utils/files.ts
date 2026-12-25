/** Files chosen for forms, by the request they are in. A page can't keep them, so they are gone when it closes. */
const files = new Map<string, File>();

const keyOf = (owner: string, name: string): string => `${owner}/${name}`;

/** `owner` is the id of a saved request, or of the tab with a new one */
export const chooseFile = (owner: string, name: string, file: File): void => void files.set(keyOf(owner, name), file);
export const isChosen = (owner: string, name: string): boolean => files.has(keyOf(owner, name));

export async function readFile(owner: string, name: string): Promise<File> {
  const file = files.get(keyOf(owner, name));
  if (!file) throw new Error(`Choose ${name.split('/').pop()} again. PingPong keeps the names of files, not their content.`);
  return file;
}

/** For when a new request is saved and gets its own id */
export function moveFiles(from: string, to: string): void {
  for (const [key, file] of files) if (key.startsWith(`${from}/`)) files.set(keyOf(to, key.slice(from.length + 1)), file);
}
