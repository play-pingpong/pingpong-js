import type { Collection } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { allFolders, defaultsOf } from './project';
import { isSecretName, type SavedValue } from './variables';

export const wordsIn = (text: string): string[] => text.toLowerCase().split(/\s+/).filter(Boolean);
export const hasWords = (words: string[], ...texts: (string | undefined)[]): boolean => {
  const text = texts.join(' ').toLowerCase();
  return words.every((word) => text.includes(word));
};
/** Cuts a text in pieces that match and pieces that don't, to mark what was found */
export function piecesOf(text: string, words: string[]): { text: string; isMatch: boolean }[] {
  const lower = text.toLowerCase();
  // Lower case can be longer in a few languages, and the places wouldn't fit any more
  const marks = lower.length === text.length ? [...text].flatMap((_, at) => words.filter((word) => lower.startsWith(word, at)).map((word) => [at, at + word.length] as const)) : [];
  const pieces: { text: string; isMatch: boolean }[] = [];
  let at = 0;
  for (const [from, to] of marks) {
    if (to <= at) continue;
    const start = Math.max(from, at);
    if (start > at) pieces.push({ text: text.slice(at, start), isMatch: false });
    const last = pieces[pieces.length - 1];
    if (last?.isMatch && start === at) last.text += text.slice(start, to);
    else pieces.push({ text: text.slice(start, to), isMatch: true });
    at = to;
  }
  if (at < text.length) pieces.push({ text: text.slice(at), isMatch: false });
  return pieces;
}

export interface FoundVariable { name: string; /** Its value, unless it is secret, and where it is from */ detail: string; collectionId?: string; folderId?: string }

/** Every variable with what it is now: saved by a request, in the environment in use, in a collection or folder, or only in another environment */
export function variablesFor(collections: Collection[], environments: Environment[], active: string, savedIn: (collectionId: string) => Record<string, SavedValue>): FoundVariable[] {
  const show = (name: string, value: unknown, isSecret: boolean | undefined, from: string) => {
    const text = typeof value === 'string' ? value : JSON.stringify(value) ?? '';
    return `${isSecret || isSecretName(name) ? '\u2022'.repeat(8) : text.length > 60 ? `${text.slice(0, 60)}\u2026` : text || 'No value'}, ${from}`;
  };
  const inEnvironment = ({ name: from, variables }: Environment): FoundVariable[] => variables.filter(({ key }) => key).map(({ key, value, isSecret }) => ({ name: key, detail: show(key, value, isSecret, `in ${from}`) }));
  const current = environments.filter(({ name }) => name === active).flatMap(inEnvironment);
  const known = new Set(current.map(({ name }) => name));
  return [
    ...collections.flatMap(({ id }) => Object.entries(savedIn(id)).map(([name, { value, by }]): FoundVariable => ({ name, detail: show(name, value, false, `saved by ${by}`), collectionId: id }))),
    ...current,
    ...collections.flatMap((collection: any) => [collection, ...allFolders(collection)].flatMap((node) => defaultsOf(node).variables.filter(({ key }) => key).map(({ key, value, isSecret }): FoundVariable => ({
      name: key, detail: show(key, value, isSecret, `in ${node.name}`), collectionId: collection.id, ...(node !== collection && { folderId: node.id }),
    })))),
    ...environments.filter(({ name }) => name !== active).flatMap(inEnvironment).filter(({ name }) => !known.has(name)),
  ];
}
