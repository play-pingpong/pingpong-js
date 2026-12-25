import React from 'react';
import { Download, Play } from 'lucide-react';
import type { ProjectAssertion } from '@pingpong-js/core';
import { useApp } from '../contexts/AppContext';
import { useAutosave } from '../hooks/useAutosave';
import type { Environment } from '../hooks/useEnvironments';
import { toProjectAssertion } from '../utils/assertions';
import { allRequests } from '../utils/project';
import AssertionsPanel from './AssertionsPanel';
import { Screen } from './bits';
import Choice from './Choice';
import { useCollectionActions } from './CollectionTree';
import { FormRow } from './RequestEditor';
import VariableTable from './VariableTable';
import { Button } from './ui/button';
import { Input } from './ui/input';

interface Form { name: string; description: string; environment: string; variables: Environment['variables']; assertions: ProjectAssertion[] }

/** Settings of a collection. They apply to every request in it. */
export default function CollectionView({ collectionId }: { collectionId: string }) {
  const { collections, environments, updateCollections } = useApp();
  const { exportCollection, openRunner } = useCollectionActions();
  const collection: any = collections.find(({ id }) => id === collectionId);
  const saved: Form = {
    name: collection?.name ?? '',
    description: collection?.description ?? '',
    environment: collection?.environment ?? '',
    variables: collection?.variables ?? [],
    assertions: (collection?.assertions ?? []).map(toProjectAssertion),
  };
  const [form, change] = useAutosave(saved, ({ name, environment, ...rest }) =>
    updateCollections((all) => all.map((item) => (item.id === collectionId ? { ...item, ...rest, name: name.trim() || item.name, environment: environment || undefined, updatedAt: Date.now() } : item)))
  );
  if (!collection) return null;
  const count = allRequests(collection).length;

  return (
    <Screen
      title={collection.name}
      actions={<><Button variant="outline" onClick={() => exportCollection(collection)}><Download /> Export</Button><Button onClick={() => openRunner(collection)}><Play /> Run</Button></>}
    >
      <div className="grid max-w-3xl gap-8 p-4">
        <section className="grid gap-4">
          <FormRow label="Name"><Input value={form.name} onChange={(event) => change({ name: event.target.value })} /></FormRow>
          <FormRow label="Description">
            <textarea rows={3} className="resize-y rounded-md border border-input bg-transparent px-3 py-2 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" value={form.description} onChange={(event) => change({ description: event.target.value })} />
          </FormRow>
          <div className="grid gap-1.5">
            <span className="text-muted-foreground">Environment</span>
            <Choice label="Environment" value={form.environment} options={[{ value: '', label: 'The one in use' }, ...environments.map(({ name }) => ({ value: name, label: `Always ${name}` }))]} onChange={(environment) => change({ environment })} />
          </div>
        </section>
        <section className="grid gap-3">
          <h2 className="font-semibold">Variables</h2>
          <p className="text-muted-foreground">For the {count} {count === 1 ? 'request' : 'requests'} in this collection. These come before variables with the same name in the workspace's environments.</p>
          <VariableTable variables={form.variables} onChange={(variables) => change({ variables })} />
        </section>
        <section className="grid gap-3">
          <h2 className="font-semibold">Assertions</h2>
          <p className="text-muted-foreground">Checked after every request when the collection runs.</p>
          <AssertionsPanel assertions={form.assertions} onChange={(assertions) => change({ assertions })} />
        </section>
      </div>
    </Screen>
  );
}
