import { useMemo } from 'react';
import { useStored } from './useStored';
import { activeEnvironmentKey } from './useWorkspaces';
import { belongsTo } from '../utils/workspace';

export interface Environment {
  name: string;
  variables: Array<{ key: string; value: string; enabled: boolean; isSecret?: boolean }>;
  /** Id of its workspace. Without one it belongs to the first. */
  workspace?: string;
  /** Id of the collection this environment was imported with, and its file there */
  project?: string;
  file?: { path: string; text: string };
}

const DEFAULT_ENVIRONMENTS: Environment[] = ['default', 'dev', 'stage', 'prod'].map((name) => ({ name, variables: [] }));
const NONE: Environment[] = [];

/** The environments of a workspace, and which one is in use */
export function useEnvironments(workspace: string) {
  const stored = useStored<Environment[]>('environments', NONE);
  const active = useStored<string>(activeEnvironmentKey(workspace), 'default');

  const environments = useMemo(() => {
    const own = stored.value.filter(belongsTo(workspace));
    return own.length ? own : DEFAULT_ENVIRONMENTS;
  }, [stored.value, workspace]);
  const current = environments.find(({ name }) => name === active.value) ?? environments[0];

  /** Changes the environments of this workspace and leaves the others alone */
  const update = (change: (own: Environment[]) => Environment[]) =>
    stored.update((all) => {
      const own = all.filter(belongsTo(workspace));
      const changed = change(own.length ? own : DEFAULT_ENVIRONMENTS).map((environment) => ({ ...environment, workspace }));
      return [...all.filter((environment) => !belongsTo(workspace)(environment)), ...changed];
    });

  return {
    environments,
    activeEnvironment: current.name,
    isLoading: stored.isLoading || active.isLoading,
    addEnvironments: (added: Environment[]) => update((own) => [...own, ...added]),
    /** A function gets the environment as it is stored now, for changes that can follow each other quickly */
    updateEnvironment: (name: string, environment: Environment | ((current: Environment) => Environment)) =>
      update((own) => own.map((item) => (item.name !== name ? item : typeof environment === 'function' ? environment(item) : environment))),
    deleteEnvironment: (name: string) => update((own) => own.filter((item) => item.name !== name)),
    setActiveEnvironment: (name: string) => active.update(() => name),
    getCurrentEnvironment: () => current,
  };
}
