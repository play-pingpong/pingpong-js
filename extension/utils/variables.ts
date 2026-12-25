import type { Collection } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';
import { allFolders, allRequests, authSources, defaultsOf, parentsOf, withFileParts } from './project';

/** A value that a request saved from its response, until PingPong closes */
export interface SavedValue { value: unknown; by: string; at: number }

interface Places { collection?: Collection; environments: Environment[]; inUse: string; saved: Record<string, SavedValue> }

/** `from` is the name of the environment, folder or collection that has it, or of the request that saved it */
export interface Found { value: unknown; from: string; isSecret?: boolean; saved?: SavedValue }

/** Where a request or folder gets a variable from. The closest one wins, just as when it is sent. */
export function findValue(name: string, { collection, environments, inUse, saved }: Places, id?: string): Found | undefined {
  if (Object.prototype.hasOwnProperty.call(saved, name)) return { value: saved[name].value, from: saved[name].by, saved: saved[name] };
  const environment = environments.find((item) => item.name === inUse);
  const isOwn = !!environment?.project && environment.project === collection?.id;
  const folders = collection ? [...allFolders(collection).filter((folder) => folder.id === id), ...parentsOf(collection, id).slice(0, -1)] : [];
  const places = [
    ...folders.map((folder) => ({ from: folder.name, variables: defaultsOf(folder).variables })),
    ...(isOwn ? [{ from: inUse, variables: environment!.variables }] : []),
    ...(collection ? [{ from: collection.name, variables: defaultsOf(collection).variables }] : []),
    ...(environment && !isOwn ? [{ from: inUse, variables: environment.variables }] : []),
  ];
  for (const { from, variables } of places) {
    // The last one counts when a name is there twice
    const variable = variables.filter(({ key, enabled }) => key === name && enabled !== false).slice(-1)[0];
    if (variable) return { value: variable.value, from, ...(variable.isSecret && { isSecret: true }) };
  }
}

/** The same, in words */
export function originOf(name: string, places: Places, id?: string): string | undefined {
  const found = findValue(name, places, id);
  if (!found?.saved) return found && `comes from ${found.from}`;
  return `was saved by ${found.from} at ${new Date(found.saved.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, for ${places.inUse}`;
}

export const namesIn = (text: string): string[] => [...new Set([...text.matchAll(/\{\{([\w.-]+)\}\}/g)].map(([, name]) => name))];

/** The environment with these values. New ones from a response are secret, because they are often tokens. */
export function withValues(environment: Environment, values: Record<string, unknown>, isSecret?: boolean): Environment {
  const variables = [...environment.variables];
  for (const [key, item] of Object.entries(values)) {
    const value = typeof item === 'string' ? item : JSON.stringify(item) ?? '';
    const index = variables.findIndex((variable) => variable.key === key);
    if (index < 0) variables.push({ key, value, enabled: true, ...(isSecret && { isSecret }) });
    else variables[index] = { ...variables[index], value, enabled: true };
  }
  return { ...environment, variables };
}

/** A token or a password, by its name */
export const isSecretName = (name: string): boolean => /token|secret|passw|api[-_]?key|session|jwt/i.test(name);

/** Everything that is written in a request, or that its folders and collection give it */
export function textAround(collection: any, request: any): string {
  const { url, headers, body, auth, graphql, multipart } = request;
  const shared = parentsOf(collection, request.id).map((node) => defaultsOf(node).headers.filter(({ disabled }) => !disabled));
  const inherited = auth?.type === 'inherit' && authSources(collection, request.id).find((source) => source.auth)?.auth;
  return JSON.stringify([url, headers, body, auth, graphql, multipart, shared, inherited]);
}

export interface Need { name: string; found?: Found; /** The request that saves it */ saver?: any }
/** The variables that some requests of a collection use, in the order they are met. One counts as missing when a request has no value for it. */
export function needsOf(collection: any, requests: any[], places: Places): Need[] {
  const needs = new Map<string, Need>();
  const savers = new Map<string, any>();
  for (const request of allRequests(collection)) for (const { variable, disabled } of withFileParts(request).actions) if (!disabled && !savers.has(variable.name)) savers.set(variable.name, request);
  for (const request of requests) {
    const names = namesIn(textAround(collection, request));
    // A value can use other variables
    for (const name of names) {
      const found = findValue(name, places, request.id);
      const has = found && found.value !== '' ? found : undefined;
      if (!needs.has(name) || !has) needs.set(name, { name, found: has, saver: savers.get(name) });
      if (has && !has.saved && !has.isSecret) names.push(...namesIn(String(has.value)).filter((next) => !names.includes(next)));
    }
  }
  return [...needs.values()];
}
