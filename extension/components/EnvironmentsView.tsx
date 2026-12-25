import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, Ellipsis, Lock, LockOpen, Pencil, Plus, Power, Trash2, TriangleAlert, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useAutosave } from '../hooks/useAutosave';
import type { Environment } from '../hooks/useEnvironments';
import { VALID_NAME, allRequests, slug, withFileParts } from '../utils/project';
import { isSecretName } from '../utils/variables';
import { EmptyState, Screen, SearchField, download, messageOf, pickFile } from './bits';
import Choice from './Choice';
import { askText, confirm } from './Dialogs';
import { cell } from './FieldTable';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Switch } from './ui/switch';

type Variables = Environment['variables'];
type Lists = Record<string, Variables>;
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
/** The one that counts when a name is there twice: the last that is on */
const indexIn = (variables: Variables = [], key: string): number => {
  const all = variables.flatMap((variable, index) => (variable.key === key ? [index] : [])).reverse();
  return all.find((index) => variables[index].enabled !== false) ?? all[0] ?? -1;
};

/** Every environment of the workspace next to each other. In a narrow window there is room for one. */
export default function EnvironmentsView({ show, isNarrow }: { show?: { search: string }; isNarrow: boolean }) {
  const { environments, activeEnvironment, collections, workspace, updateEnvironment } = useApp();
  const manage = useManage();
  const [search, setSearch] = useState('');
  useEffect(() => { if (show) setSearch(show.search); }, [show]);
  const [isShown, setIsShown] = useState(false);
  const [selected, setSelected] = useState(activeEnvironment);

  const [lists, change] = useAutosave<Lists>(Object.fromEntries(environments.map(({ name, variables }) => [name, variables])), async (next) => {
    for (const { name, variables } of environments) if (next[name] && !same(next[name], variables)) await updateEnvironment(name, (current) => ({ ...current, variables: next[name] }));
  });
  const listOf = (name: string): Variables => lists[name] ?? [];
  const all = environments.flatMap(({ name }) => listOf(name));
  const names = [...new Set(all.map(({ key }) => key))].filter(Boolean);
  const shown = names.filter((name) => name.toLowerCase().includes(search.trim().toLowerCase()));
  const isSecret = (key: string) => all.some((variable) => variable.key === key && variable.isSecret);
  const isOff = (key: string) => !all.some((variable) => variable.key === key && variable.enabled !== false);
  const find = (name: string, key: string) => listOf(name)[indexIn(listOf(name), key)];
  const savers = useMemo(() => new Map<string, string>(collections.flatMap((collection) => allRequests(collection)).flatMap((request) =>
    withFileParts(request).actions.filter(({ disabled, variable }: any) => !disabled && variable.scope === 'environment').map(({ variable }: any) => [variable.name, request.name] as [string, string]))), [collections]);

  const setValue = (environment: string, key: string, value: string) => {
    const list = listOf(environment);
    const index = indexIn(list, key);
    change({ [environment]: index < 0 ? [...list, { key, value, enabled: !isOff(key), ...(isSecret(key) && { isSecret: true }) }] : list.map((variable, i) => (i === index ? { ...variable, value } : variable)) });
  };
  const editAll = (key: string, edit: (variable: Variables[number]) => Variables) =>
    change(Object.fromEntries(environments.map(({ name }) => [name, listOf(name).flatMap((variable) => (variable.key === key ? edit(variable) : [variable]))])));
  /** Says what is wrong with a new name */
  const isNameFine = (name: string): boolean => {
    const problem = !VALID_NAME.test(name) ? 'A name can have letters, numbers, dots, dashes and underscores' : names.includes(name) ? `There already is a variable called ${name}` : '';
    if (problem) toast.error(problem);
    return !problem;
  };
  const add = (name: string, environment = activeEnvironment): boolean => {
    if (!name || !isNameFine(name)) return false;
    change({ [environment]: [...listOf(environment), { key: name, value: '', enabled: true, ...(isSecretName(name) && { isSecret: true }) }] });
    return true;
  };
  const rename = (key: string, name: string): boolean => {
    if (!name || name === key || !isNameFine(name)) return false;
    editAll(key, (variable) => [{ ...variable, key: name }]);
    return true;
  };
  const remove = async (key: string) => {
    const users = environments.filter(({ name }) => find(name, key)?.value).map(({ name }) => name);
    if (users.length && !(await confirm({ title: `Delete ${key}?`, description: `It has a value in ${users.join(', ')}. It can't be undone.`, action: 'Delete variable' }))) return;
    editAll(key, () => []);
  };
  const actions = { rename: async (key: string) => { const name = await askText({ title: `Rename ${key}`, label: 'Name', action: 'Rename', value: key }); if (name) rename(key, name); }, remove, toggleSecret: (key: string) => editAll(key, (variable) => [{ ...variable, isSecret: !isSecret(key) }]), toggle: (key: string) => editAll(key, (variable) => [{ ...variable, enabled: isOff(key) }]) };
  const menuOf = (key: string) => <VariableMenu name={key} isSecret={isSecret(key)} isOff={isOff(key)} onRename={() => void actions.rename(key)} onSecret={() => actions.toggleSecret(key)} onToggle={() => actions.toggle(key)} onRemove={() => void remove(key)} />;

  const valueOf = (environment: Environment, key: string, className?: string) => {
    const value = find(environment.name, key)?.value ?? '';
    const hides = isSecret(key) && !isShown;
    return (
      <span className="flex min-w-0 items-center">
        <input
          className={cn(cell, isOff(key) && 'text-muted-foreground line-through', !value && 'placeholder:text-warning', className)} type={hides ? 'password' : 'text'} autoComplete="off" spellCheck={false}
          aria-label={`${key} in ${environment.name}`} placeholder="Not set" value={value} onChange={(event) => setValue(environment.name, key, event.target.value)}
        />
        {value && savers.has(key) && <span className="max-w-32 shrink-0 truncate pr-3 text-xs text-muted-foreground" title={`Saved by ${savers.get(key)}`}>Saved by {savers.get(key)}</span>}
      </span>
    );
  };
  const about = (
    <p className="text-xs leading-relaxed text-muted-foreground">
      Use a variable in a request as <code className="font-mono text-code-variable">{'{{name}}'}</code>. Every collection in {workspace.name} can use these, except those of an imported project, which only that project uses.<br />
      Secret values stay on this device. Exports have their names only.
    </p>
  );
  const secrets = <label className="flex items-center gap-2 whitespace-nowrap"><Switch checked={isShown} onCheckedChange={setIsShown} /> Show secret values</label>;

  if (isNarrow) {
    const environment = environments.find(({ name }) => name === selected) ?? environments[0];
    const own = names.filter((name) => find(environment.name, name));
    return (
      <Screen title="Environments" actions={<EnvironmentMenu environment={environment} manage={manage} onSelect={setSelected} />}>
        <div className="flex gap-2 border-b p-4">
          <Choice label="Environment to edit" className="min-w-0 flex-1" value={environment.name} options={environments.map(({ name }) => ({ value: name, label: name === activeEnvironment ? `${name}, in use` : name }))} onChange={setSelected} />
          <Button variant="outline" size="icon" aria-label="New environment" title="New environment" onClick={async () => { const name = await manage.create(); if (name) setSelected(name); }}><Plus /></Button>
        </div>
        <ul>
          {own.map((name) => (
            <li key={name} className="group border-b py-1.5">
              <div className="flex items-center gap-2 pr-3 pl-4"><Name name={name} isSecret={isSecret(name)} isOff={isOff(name)} /><span className="ml-auto">{menuOf(name)}</span></div>
              {valueOf(environment, name, 'h-7 px-4')}
            </li>
          ))}
        </ul>
        {!own.length && <EmptyState title={`${environment.name} has no variables yet`} />}
        <div className="grid gap-4 p-4">
          <Button variant="ghost" size="sm" className="justify-self-start text-brand hover:text-brand" onClick={async () => { const name = await askText({ title: `New variable in ${environment.name}`, label: 'Name', action: 'Add' }); if (name) add(name, environment.name); }}><Plus /> Add a variable</Button>
          {own.some(isSecret) && secrets}
          {about}
        </div>
      </Screen>
    );
  }

  // One that has no variables at all isn't used yet
  const gaps = environments.map(({ name }) => ({ name, missing: listOf(name).some(({ value }) => value) ? names.filter((key) => !isOff(key) && !find(name, key)?.value).length : 0 })).filter(({ missing }) => missing);
  return (
    <Screen title="Environments" actions={<><Button variant="outline" onClick={() => manage.importFile()}><Upload /> Import</Button><Button onClick={() => void manage.create()}><Plus /> New environment</Button></>}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5">
        <div className="flex w-64"><SearchField label="Search variables" value={search} onChange={setSearch} /></div>
        {secrets}
        {!!gaps.length && <p role="status" className="ml-auto flex items-center gap-1.5 text-warning"><TriangleAlert className="size-4 shrink-0" /> {gaps.slice(0, 2).map(({ name, missing }) => `${name} has no value for ${missing} ${missing === 1 ? 'variable' : 'variables'}`).join(', ')}{gaps.length > 2 && ' and more'}</p>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-max min-w-full border-separate border-spacing-0 text-left [&_td]:border-b [&_th]:border-b [&_tr>*+*]:border-l">
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-10 w-56 min-w-56 bg-background px-4 font-normal text-muted-foreground">Variable</th>
              {environments.map((environment) => (
                <th key={environment.name} scope="col" className="min-w-52 py-1 pr-1 pl-3 font-normal">
                  <span className="flex items-center gap-2">
                    <span className={cn('size-2 shrink-0 rounded-full', environment.name === activeEnvironment ? 'bg-success' : 'border border-muted-foreground')} />
                    <span className="max-w-48 truncate font-semibold" title={environment.name}>{environment.name}</span>
                    {environment.name === activeEnvironment && <span className="text-muted-foreground">In use</span>}
                    <span className="ml-auto"><EnvironmentMenu environment={environment} manage={manage} /></span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((name, index) => (
              <tr key={index} className="group">
                <th scope="row" className="sticky left-0 z-10 bg-background py-0 pr-1 pl-4 font-normal"><span className="flex items-center gap-2"><Name name={name} isSecret={isSecret(name)} isOff={isOff(name)} /><span className="ml-auto opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 has-data-popup-open:opacity-100">{menuOf(name)}</span></span></th>
                {environments.map((environment) => <td key={environment.name} className="p-0">{valueOf(environment, name)}</td>)}
              </tr>
            ))}
            {!search.trim() && (
              <tr><th scope="row" className="sticky left-0 z-10 bg-background p-0 font-normal"><NewName onAdd={(name) => add(name)} /></th>{environments.map(({ name }) => <td key={name} />)}</tr>
            )}
          </tbody>
        </table>
      </div>
      {!!search.trim() && !shown.length && <EmptyState title={`Nothing matches "${search.trim()}"`} />}
      <div className="p-4">{about}</div>
    </Screen>
  );
}

const Name = ({ name, isSecret, isOff }: { name: string; isSecret: boolean; isOff: boolean }) => (
  <>
    <span className={cn('min-w-0 truncate font-mono text-[13px]', isOff ? 'text-muted-foreground line-through' : VALID_NAME.test(name) ? 'text-code-variable' : 'text-destructive')} title={VALID_NAME.test(name) ? name : `${name} can't be used. A name can have letters, numbers, dots, dashes and underscores.`}>{name}</span>
    {isSecret && <Lock role="img" aria-label="Secret" className="size-3.5 shrink-0 text-muted-foreground" />}
  </>
);

/** Adds a variable once its name is finished, because half a name can be the one of another */
function NewName({ onAdd }: { onAdd: (name: string) => boolean }) {
  const [name, setName] = useState('');
  const finish = () => { if (name.trim() && onAdd(name.trim())) setName(''); };
  return <input className={cn(cell, 'px-4')} aria-label="Name of a new variable" placeholder="Name" spellCheck={false} value={name} onChange={(event) => setName(event.target.value)} onBlur={finish} onKeyDown={(event) => event.key === 'Enter' && finish()} />;
}

function VariableMenu({ name, isSecret, isOff, onRename, onSecret, onToggle, onRemove }: { name: string; isSecret: boolean; isOff: boolean; onRename: () => void; onSecret: () => void; onToggle: () => void; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`More for ${name}`} title="More" />}><Ellipsis /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem onClick={onRename}><Pencil /> Rename</DropdownMenuItem>
        <DropdownMenuItem onClick={onSecret}>{isSecret ? <><LockOpen /> Not secret</> : <><Lock /> Make it secret</>}</DropdownMenuItem>
        <DropdownMenuItem onClick={onToggle}><Power /> {isOff ? 'Switch on' : 'Switch off'}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onRemove}><Trash2 /> Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

type Manage = ReturnType<typeof useManage>;
function EnvironmentMenu({ environment, manage, onSelect }: { environment: Environment; manage: Manage; onSelect?: (name: string) => void }) {
  const { environments, activeEnvironment, setActiveEnvironment } = useApp();
  const select = (name: string | null) => { if (name) onSelect?.(name); };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`More for ${environment.name}`} title="More" />}><Ellipsis /></DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuItem disabled={environment.name === activeEnvironment} onClick={() => void setActiveEnvironment(environment.name)}><Check /> Use {environment.name}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={async () => select(await manage.rename(environment))}><Pencil /> Rename</DropdownMenuItem>
        <DropdownMenuItem onClick={async () => select(await manage.duplicate(environment))}><Copy /> Duplicate</DropdownMenuItem>
        <DropdownMenuItem onClick={() => manage.importFile(environment)}><Upload /> Import variables</DropdownMenuItem>
        <DropdownMenuItem onClick={() => manage.exportFile(environment)}><Download /> Export</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" disabled={environments.length === 1} onClick={() => void manage.remove(environment)}><Trash2 /> Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** What can be done with an environment as a whole */
function useManage() {
  const { environments, activeEnvironment, collections, addEnvironments, updateEnvironment, deleteEnvironment, setActiveEnvironment, updateCollections } = useApp();
  const isFree = (name: string): boolean => {
    const isTaken = environments.some((item) => item.name === name);
    if (isTaken) toast.error(`There already is an environment called ${name}`);
    return !isTaken;
  };
  const askName = async (question: { title: string; action: string; value?: string }): Promise<string | null> => {
    const name = await askText({ ...question, label: 'Name' });
    return name && name !== question.value && isFree(name) ? name : null;
  };
  /** Adds variables to an environment. Those with the same name get the new value. */
  const merge = (current: Environment, added: Variables): Environment => ({ ...current, variables: [...current.variables.filter(({ key }) => !added.some((variable) => variable.key === key)), ...added] });
  return {
    create: async () => {
      const name = await askName({ title: 'New environment', action: 'Create' });
      if (name) await addEnvironments([{ name, variables: [] }]);
      return name;
    },
    duplicate: async (environment: Environment) => {
      const name = await askName({ title: `Duplicate ${environment.name}`, action: 'Duplicate', value: `${environment.name} copy` }) ?? null;
      if (name) await addEnvironments([{ name, variables: environment.variables }]);
      return name;
    },
    rename: async (environment: Environment) => {
      const name = await askName({ title: `Rename ${environment.name}`, action: 'Rename', value: environment.name });
      if (!name) return null;
      await updateEnvironment(environment.name, (current) => ({ ...current, name }));
      // Collections and the workspace refer to it by name
      await updateCollections((all) => all.map((item) => (item.environment === environment.name ? { ...item, environment: name } : item)));
      if (activeEnvironment === environment.name) await setActiveEnvironment(name);
      return name;
    },
    remove: async (environment: Environment) => {
      const users = collections.filter((collection) => collection.environment === environment.name).map(({ name }) => name);
      const description = `This deletes its ${environment.variables.length} variables${users.length ? `, which ${users.join(', ')} always uses` : ''}. It can't be undone.`;
      if (!(await confirm({ title: `Delete ${environment.name}?`, description, action: 'Delete environment' }))) return;
      await updateCollections((all) => all.map((item) => (item.environment === environment.name ? { ...item, environment: undefined } : item)));
      await deleteEnvironment(environment.name);
    },
    /** Adds the variables in a file to an environment, or makes a new one of them */
    importFile: (into?: Environment) => pickFile('.json', async (file) => {
      try {
        const data = JSON.parse(await file.text());
        const list = Array.isArray(data) ? data : data.variables;
        if (!Array.isArray(list) || list.some((variable) => typeof variable?.key !== 'string')) throw new Error('it has no list of variables');
        const added: Variables = list.map(({ key, value, enabled, isSecret }) => ({ key, value: String(value ?? ''), enabled: enabled !== false, isSecret }));
        const name = (typeof data.name === 'string' && data.name.trim()) || file.name.replace(/\.json$/i, '');
        const target = into ?? environments.find((item) => item.name === name);
        if (!into && target && !(await confirm({ title: `Add these to ${name}?`, description: `There already is an environment called ${name}. The ${added.length} variables in the file are added to it, and take the place of those with the same name.`, action: 'Add them', isSafe: true }))) return;
        if (target) await updateEnvironment(target.name, (current) => merge(current, added));
        else await addEnvironments([{ name, variables: added }]);
        toast.success(target ? `${added.length} variables added to ${target.name}` : `${name} imported`);
      } catch (error) {
        toast.error(`This file can't be imported: ${messageOf(error)}`);
      }
    }),
    exportFile: ({ name, variables: own }: Environment) => {
      const variables = own.map((variable) => (variable.isSecret ? { ...variable, value: '' } : variable));
      download(`${slug(name)}.json`, JSON.stringify({ name, variables }, null, 2), 'application/json');
      toast.success(variables.some(({ isSecret }) => isSecret) ? 'Environment exported, without its secret values' : 'Environment exported');
    },
  };
}
