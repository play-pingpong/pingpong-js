import { useState, useEffect } from 'react';
import platformAPI from '../utils/platformAPI';

export interface Environment {
  name: string;
  variables: Array<{ key: string; value: string; enabled: boolean; isSecret?: boolean }>;
  /** Id of the collection this environment was imported with, and its file there */
  project?: string;
  file?: { path: string; text: string };
}

const DEFAULT_ENVIRONMENTS: Environment[] = [
  { name: 'default', variables: [] },
  { name: 'dev', variables: [] },
  { name: 'stage', variables: [] },
  { name: 'prod', variables: [] },
];

/**
 * Custom hook to manage environments and active environment
 * Encapsulates all environment-related state and logic
 */
export function useEnvironments() {
  const [environments, setEnvironments] = useState<Environment[]>(DEFAULT_ENVIRONMENTS);
  const [activeEnvironment, setActiveEnvironment] = useState<string>('default');
  const [isLoading, setIsLoading] = useState(true);

  // Load environments from storage
  useEffect(() => {
    const loadEnvironments = async () => {
      try {
        const result = await platformAPI.storage.get(['activeEnvironment', 'environments']);
        const activeEnv = result.activeEnvironment || 'default';
        let envs = result.environments || [];

        // Initialize default environments if not present
        if (envs.length === 0) {
          envs = DEFAULT_ENVIRONMENTS;
          await platformAPI.storage.set({ environments: envs });
        }

        setActiveEnvironment(activeEnv);
        setEnvironments(envs);
      } catch (error) {
        console.error('Failed to load environments:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadEnvironments();
  }, []);

  // Save environments to storage
  const saveEnvironments = async (updatedEnvironments: Environment[]) => {
    try {
      await platformAPI.storage.set({ environments: updatedEnvironments });
      setEnvironments(updatedEnvironments);
    } catch (error) {
      console.error('Failed to save environments:', error);
      throw error;
    }
  };

  // Save active environment to storage
  const saveActiveEnvironment = async (envName: string) => {
    try {
      await platformAPI.storage.set({ activeEnvironment: envName });
      setActiveEnvironment(envName);
    } catch (error) {
      console.error('Failed to save active environment:', error);
      throw error;
    }
  };

  // Get current environment variables
  const getCurrentEnvironment = () => {
    return environments.find(env => env.name === activeEnvironment) || environments[0];
  };

  // Get variables as key-value object for resolution
  const getEnvironmentVariables = () => {
    const currentEnv = getCurrentEnvironment();
    return currentEnv.variables
      .filter(v => v.enabled)
      .reduce((acc, v) => {
        acc[v.key] = v.value;
        return acc;
      }, {} as Record<string, string>);
  };

  return {
    environments,
    activeEnvironment,
    isLoading,
    setEnvironments: saveEnvironments,
    addEnvironment: (environment: Environment) => saveEnvironments([...environments, environment]),
    updateEnvironment: (name: string, environment: Environment) =>
      saveEnvironments(environments.map(env => (env.name === name ? environment : env))),
    deleteEnvironment: (name: string) => saveEnvironments(environments.filter(env => env.name !== name)),
    setActiveEnvironment: saveActiveEnvironment,
    getCurrentEnvironment,
    getEnvironmentVariables,
  };
}
