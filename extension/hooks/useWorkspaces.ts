import { v4 as uuidv4 } from 'uuid';
import type { Collection } from '@pingpong-js/core';
import type { Environment } from './useEnvironments';
import { useStored } from './useStored';
import platformAPI from '../utils/platformAPI';
import { forgetRuns } from '../utils/runs';
import { FIRST_WORKSPACE, Workspace, belongsTo, filesToWorkspace } from '../utils/workspace';

const FIRST = [FIRST_WORKSPACE];

/** Workspaces, and which one is open. Collections, environments and history each belong to one. */
export function useWorkspaces() {
  const stored = useStored<Workspace[]>('workspaces', FIRST);
  const active = useStored<string>('activeWorkspace', FIRST_WORKSPACE.id);
  const collections = useStored<Collection[]>('collections', []);
  const environments = useStored<Environment[]>('environments', []);
  const history = useStored<any[]>('history', []);
  const workspace = stored.value.find(({ id }) => id === active.value) ?? stored.value[0];

  const switchWorkspace = (id: string) => active.update(() => id);

  const createWorkspace = async (name: string) => {
    const id = uuidv4();
    await stored.update((all) => [...all, { id, name }]);
    await switchWorkspace(id);
  };

  return {
    workspaces: stored.value,
    workspace,
    isLoading: stored.isLoading || active.isLoading,
    switchWorkspace,
    createWorkspace,
    renameWorkspace: (id: string, name: string) => stored.update((all) => all.map((item) => (item.id === id ? { ...item, name } : item))),
    /** Deletes the workspace and everything in it */
    deleteWorkspace: async (id: string) => {
      const next = stored.value.find((item) => item.id !== id);
      if (!next) return;
      if (workspace.id === id) await switchWorkspace(next.id);
      await stored.update((all) => all.filter((item) => item.id !== id));
      const others = <T,>(all: T[]) => all.filter((item) => !belongsTo(id)(item as { workspace?: string }));
      await forgetRuns(collections.value.filter(belongsTo(id) as (item: any) => boolean).map((collection) => collection.id));
      await collections.update(others);
      await environments.update(others);
      await history.update(others);
      await platformAPI.storage.remove(activeEnvironmentKey(id));
    },
    /** Adds a workspace from its files and opens it. Returns the files that can't be shown. */
    importWorkspace: async (files: Record<string, string>) => {
      const imported = filesToWorkspace(files, uuidv4);
      await collections.update((all) => [...all, ...imported.collections]);
      await environments.update((all) => [...all, ...imported.environments]);
      await stored.update((all) => [...all, imported.workspace]);
      const [first] = imported.environments;
      if (first) await platformAPI.storage.set({ [activeEnvironmentKey(imported.workspace.id)]: first.name });
      await switchWorkspace(imported.workspace.id);
      return imported;
    },
  };
}

/** The first workspace keeps the key from before there were workspaces */
export const activeEnvironmentKey = (workspace: string): string =>
  workspace === FIRST_WORKSPACE.id ? 'activeEnvironment' : `activeEnvironment_${workspace}`;
