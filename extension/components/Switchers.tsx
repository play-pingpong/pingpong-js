import React from 'react';
import { Check, ChevronDown, Download, Layers, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import type { Environment } from '../hooks/useEnvironments';
import { slug } from '../utils/project';
import { unzipProject, zipProject } from '../utils/projectZip';
import { keysOf } from '../utils/shortcuts';
import { workspaceToFiles } from '../utils/workspace';
import { Keys, download, messageOf, pickFile } from './bits';
import { askText, confirm } from './Dialogs';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';

const TYPED = 'Tokens and passwords typed in these requests are not in the files. Use a secret variable to share its name:';
/** Says which files an import couldn't show, or an export couldn't hold */
const tellLeftOut = (title: string, items: string[]) => {
  if (items.length) toast(`${title}\n${items.join('\n')}`, { duration: 10000 });
};

const Current = () => <Check role="img" aria-label="In use" className="ml-auto text-brand" />;
/** The first address in an environment, which tells it apart better than its name */
const addressOf = ({ variables }: Environment): string | undefined => variables.find(({ value, enabled, isSecret }) => enabled !== false && !isSecret && /^https?:\/\//i.test(value))?.value;

export function WorkspaceSwitcher({ withIcon }: { withIcon?: boolean }) {
  const { workspaces, workspace, collections, environments, switchWorkspace, createWorkspace, renameWorkspace, deleteWorkspace, importWorkspace } = useApp();

  const create = async () => {
    const name = await askText({ title: 'New workspace', label: 'Name', action: 'Create' });
    if (name) await createWorkspace(name);
  };
  const rename = async () => {
    const name = await askText({ title: 'Rename workspace', label: 'Name', action: 'Rename', value: workspace.name });
    if (name) await renameWorkspace(workspace.id, name);
  };
  const remove = async () => {
    const count = `${collections.length} ${collections.length === 1 ? 'collection' : 'collections'}`;
    if (await confirm({ title: `Delete ${workspace.name}?`, description: `This deletes its ${count}, its environments and its history. It can't be undone.`, action: 'Delete workspace' })) {
      await deleteWorkspace(workspace.id);
      toast.success(`${workspace.name} deleted`);
    }
  };
  const importZip = () => pickFile('.zip', async (file) => {
    try {
      const { workspace: added, notShown } = await importWorkspace(unzipProject(new Uint8Array(await file.arrayBuffer())));
      toast.success(`${added.name} imported`);
      tellLeftOut('These files can\'t be shown here, but stay in the workspace:', notShown);
    } catch (error) {
      toast.error(`This workspace can't be imported: ${messageOf(error)}`);
    }
  });
  const exportZip = () => {
    try {
      const { files, leftOut, typed } = workspaceToFiles(workspace, collections, environments);
      const folder = slug(workspace.name);
      download(`${folder}.zip`, zipProject(folder, files), 'application/zip');
      toast.success('Workspace exported, without its secret values');
      tellLeftOut('Not in the files:', leftOut);
      tellLeftOut(TYPED, typed);
    } catch (error) {
      toast.error(`This workspace can't be exported: ${messageOf(error)}`);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="min-w-0 shrink font-medium" />}>
        {withIcon && <Layers />}
        <span className="sr-only">Workspace: </span>
        <span className="truncate">{workspace.name}</span>
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60">
        {workspaces.map(({ id, name }) => (
          <DropdownMenuItem key={id} onClick={() => switchWorkspace(id)}><span className="truncate">{name}</span>{id === workspace.id && <Current />}</DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={create}><Plus /> New workspace</DropdownMenuItem>
        <DropdownMenuItem onClick={importZip}><Upload /> Import a workspace</DropdownMenuItem>
        <DropdownMenuItem onClick={exportZip}><Download /> Export {workspace.name}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={rename}><Pencil /> Rename {workspace.name}</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" disabled={workspaces.length === 1} onClick={remove}><Trash2 /> Delete {workspace.name}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function EnvironmentSwitcher({ onManage }: { onManage: () => void }) {
  const { environments, activeEnvironment, setActiveEnvironment } = useApp();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="min-w-0 shrink font-medium" />}>
        <span className="size-2 shrink-0 rounded-full bg-success" />
        <span className="sr-only">Environment: </span>
        <span className="truncate">{activeEnvironment}</span>
        <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        {environments.map((environment) => {
          const { name } = environment;
          const address = addressOf(environment);
          return (
            <DropdownMenuItem key={name} className="gap-3 px-2 py-1.5" onClick={() => setActiveEnvironment(name)}>
              <span className={cn('size-2 shrink-0 rounded-full', name === activeEnvironment ? 'bg-success' : 'border border-muted-foreground')} />
              <span className="min-w-0"><span className={cn('block truncate', name === activeEnvironment && 'font-medium')}>{name}</span>{address && <span className="block truncate font-mono text-xs text-muted-foreground">{address}</span>}</span>
              {name === activeEnvironment && <Current />}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onManage}><Layers /> Edit environments <span className="ml-auto"><Keys>{keysOf('environments')}</Keys></span></DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
