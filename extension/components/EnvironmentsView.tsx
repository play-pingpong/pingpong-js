import React, { useState } from 'react';
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useAutosave } from '../hooks/useAutosave';
import type { Environment } from '../hooks/useEnvironments';
import { slug } from '../utils/project';
import { Screen, download, messageOf, pickFile } from './bits';
import { askText, confirm } from './Dialogs';
import VariableTable from './VariableTable';
import { Button } from './ui/button';

export default function EnvironmentsView() {
  const { environments, activeEnvironment, collections, workspace, addEnvironments, updateEnvironment, deleteEnvironment, setActiveEnvironment, updateCollections } = useApp();
  const [selected, setSelected] = useState(activeEnvironment);
  const environment = environments.find(({ name }) => name === selected) ?? environments[0];

  const askName = async (question: { title: string; action: string; value?: string }): Promise<string | null> => {
    const name = await askText({ ...question, label: 'Name' });
    if (!name || name === question.value) return null;
    if (!environments.some((item) => item.name === name)) return name;
    toast.error(`There already is an environment called ${name}`);
    return null;
  };
  const create = async () => {
    const name = await askName({ title: 'New environment', action: 'Create' });
    if (!name) return;
    await addEnvironments([{ name, variables: [] }]);
    setSelected(name);
  };
  const rename = async () => {
    const name = await askName({ title: `Rename ${environment.name}`, action: 'Rename', value: environment.name });
    if (!name) return;
    await updateEnvironment(environment.name, { ...environment, name });
    // Collections and the workspace refer to it by name
    await updateCollections((all) => all.map((item) => (item.environment === environment.name ? { ...item, environment: name } : item)));
    if (activeEnvironment === environment.name) await setActiveEnvironment(name);
    setSelected(name);
  };
  const remove = async () => {
    const users = collections.filter((collection) => collection.environment === environment.name).map(({ name }) => name);
    const description = `This deletes its ${environment.variables.length} variables${users.length ? `, which ${users.join(', ')} always uses` : ''}. It can't be undone.`;
    if (!(await confirm({ title: `Delete ${environment.name}?`, description, action: 'Delete environment' }))) return;
    await updateCollections((all) => all.map((item) => (item.environment === environment.name ? { ...item, environment: undefined } : item)));
    await deleteEnvironment(environment.name);
  };
  const importFile = () => pickFile('.json', async (file) => {
    try {
      const data = JSON.parse(await file.text());
      const added: Environment['variables'] = Array.isArray(data) ? data : data.variables;
      if (!Array.isArray(added) || added.some((variable) => typeof variable?.key !== 'string')) throw new Error('it has no list of variables');
      const variables = [...environment.variables.filter(({ key }) => !added.some((variable) => variable.key === key)), ...added.map(({ key, value, enabled, isSecret }) => ({ key, value: String(value ?? ''), enabled: enabled !== false, isSecret }))];
      await updateEnvironment(environment.name, { ...environment, variables });
      toast.success(`${added.length} variables added to ${environment.name}`);
    } catch (error) {
      toast.error(`This file can't be imported: ${messageOf(error)}`);
    }
  });
  const exportFile = () => {
    const variables = environment.variables.map((variable) => (variable.isSecret ? { ...variable, value: '' } : variable));
    download(`${slug(environment.name)}.json`, JSON.stringify({ name: environment.name, variables }, null, 2), 'application/json');
    toast.success(variables.some(({ isSecret }) => isSecret) ? 'Environment exported, without its secret values' : 'Environment exported');
  };

  return (
    <Screen title="Environments" actions={<Button variant="outline" onClick={create}><Plus /> New environment</Button>}>
      <div className="flex min-h-full flex-wrap content-start md:flex-nowrap">
        <nav aria-label="Environments" className="w-full p-2 md:w-60 md:border-r">
          <ul>
            {environments.map((item) => (
              <li key={item.name}>
                <button type="button" aria-current={item === environment || undefined} onClick={() => setSelected(item.name)} className={cn('flex h-8 w-full items-center gap-2 rounded-md px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', item === environment ? 'bg-accent' : 'hover:bg-accent/60')}>
                  <span className={cn('size-2 shrink-0 rounded-full', item.name === activeEnvironment ? 'bg-success' : 'border border-muted-foreground')} />
                  <span className="truncate">{item.name}</span>
                  {item.name === activeEnvironment && <span className="ml-auto text-xs text-muted-foreground">In use</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <section aria-label={environment.name} className="grid min-w-0 flex-1 basis-80 content-start gap-4 p-4">
          <header className="flex flex-wrap items-center gap-1">
            <h2 className="mr-auto truncate font-semibold">{environment.name}</h2>
            {environment.name !== activeEnvironment && <Button size="sm" onClick={() => setActiveEnvironment(environment.name)}>Use this environment</Button>}
            <Button variant="ghost" size="icon-sm" title="Rename" aria-label="Rename" onClick={rename}><Pencil /></Button>
            <Button variant="ghost" size="icon-sm" title="Import variables" aria-label="Import variables" onClick={importFile}><Upload /></Button>
            <Button variant="ghost" size="icon-sm" title="Export variables" aria-label="Export variables" onClick={exportFile}><Download /></Button>
            <Button variant="ghost" size="icon-sm" title="Delete" aria-label="Delete" disabled={environments.length === 1} onClick={remove}><Trash2 /></Button>
          </header>
          <p className="text-muted-foreground">
            Use a variable in a request as <code className="font-mono text-code-variable">{'{{name}}'}</code>.{' '}
            {environment.project ? `Only ${collections.find(({ id }) => id === environment.project)?.name ?? 'its collection'} uses these.` : `Every collection in ${workspace.name} can use these.`}{' '}
            Secret values stay on this device and are never exported.
          </p>
          <EnvironmentForm key={environment.name} environment={environment} />
        </section>
      </div>
    </Screen>
  );
}

function EnvironmentForm({ environment }: { environment: Environment }) {
  const { updateEnvironment } = useApp();
  const [{ variables }, change] = useAutosave({ variables: environment.variables }, (next) => updateEnvironment(environment.name, { ...environment, ...next }));
  return <VariableTable variables={variables} onChange={(next) => change({ variables: next })} />;
}
