import { useEffect, useMemo } from 'react';
import type { Collection } from '@pingpong-js/core';
import { useStored } from './useStored';
import platformAPI from '../utils/platformAPI';
import { DEFAULT_SITEMAP_COLLECTION } from '../utils/defaultCollections';
import { FIRST_WORKSPACE, belongsTo, withBracedVariables, withOlderSettings, withWorkingExample } from '../utils/workspace';

const NONE: Collection[] = [];

/** The collections of a workspace */
export function useCollections(workspace: string) {
  const stored = useStored<Collection[]>('collections', NONE);

  // The first run starts with an example
  useEffect(() => {
    platformAPI.storage.get('defaultCollectionLoaded').then(async ({ defaultCollectionLoaded }) => {
      if (defaultCollectionLoaded) return;
      await platformAPI.storage.set({ defaultCollectionLoaded: true });
      await stored.update((all) => (all.some(({ id }) => id === DEFAULT_SITEMAP_COLLECTION.id) ? all : [DEFAULT_SITEMAP_COLLECTION, ...all]));
    });
  }, []);

  useEffect(() => {
    if (stored.isLoading || stored.value.every((collection) => withWorkingExample(collection) === collection)) return;
    stored.update((all) => all.map(withWorkingExample)).catch((error) => console.error('Failed to update the example collection:', error));
  }, [stored.isLoading]);

  useEffect(() => {
    if (stored.isLoading) return;
    const keyOf = ({ id }: Collection) => `collection_settings_${id}`;
    (async () => {
      const older = await platformAPI.storage.get(stored.value.map(keyOf));
      const keys = Object.keys(older).filter((key) => older[key]);
      if (keys.length) {
        await stored.update((all) => all.map((collection) => withOlderSettings(collection, older[keyOf(collection)])));
        await platformAPI.storage.remove(keys);
      }
      const { variablesConverted, environments = [] } = await platformAPI.storage.get(['variablesConverted', 'environments']);
      if (variablesConverted) return;
      await stored.update((all) => all.map((collection: any) =>
        withBracedVariables(collection, environments.filter(belongsTo(collection.workspace ?? FIRST_WORKSPACE.id)))));
      await platformAPI.storage.set({ variablesConverted: true });
    })().catch((error) => console.error('Failed to update older collections:', error));
  }, [stored.isLoading]);

  const collections = useMemo(() => stored.value.filter(belongsTo(workspace) as (item: any) => boolean), [stored.value, workspace]);

  return {
    collections,
    isLoading: stored.isLoading,
    /** Changes the collections of this workspace and leaves the others alone */
    updateCollections: (change: (own: any[]) => any[]) =>
      stored.update((all) => [
        ...all.filter((item) => !belongsTo(workspace)(item as any)),
        ...change(all.filter(belongsTo(workspace) as (item: any) => boolean)).map((item) => ({ ...item, workspace })),
      ]),
  };
}
