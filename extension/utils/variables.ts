import type { Collection } from '@pingpong-js/core';
import type { Environment } from '../hooks/useEnvironments';

/** A value that a request saved from its response, until PingPong closes */
export interface SavedValue { value: unknown; by: string; at: number }

interface Places { collection?: Collection; environments: Environment[]; inUse: string; saved: Record<string, SavedValue> }

/** Where a request gets a variable from, in words. The closest one wins, just as when it is sent. */
export function originOf(name: string, { collection, environments, inUse, saved }: Places): string | undefined {
  const has = (list: Environment['variables'] = []) => list.some(({ key, enabled }) => key === name && enabled !== false);
  if (Object.prototype.hasOwnProperty.call(saved, name)) {
    const { by, at } = saved[name];
    return `was saved by ${by} at ${new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}, for ${inUse}`;
  }
  const environment = environments.find((item) => item.name === inUse);
  const isInEnvironment = has(environment?.variables);
  if (isInEnvironment && environment!.project && environment!.project === collection?.id) return `comes from ${inUse}`;
  if (has((collection as any)?.variables)) return `comes from ${collection!.name}`;
  return isInEnvironment ? `comes from ${inUse}` : undefined;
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
