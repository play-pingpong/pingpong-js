import React from 'react';
import { Check, ChevronDown, Download, Layers, Pencil, Plus, SlidersHorizontal, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { slug } from '../utils/project';
import { unzipProject, zipProject } from '../utils/projectZip';
import { workspaceToFiles } from '../utils/workspace';
import { download, messageOf, pickFile } from './bits';
import { askText, confirm } from './Dialogs';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';

export const TYPED = 'Tokens and passwords typed in these requests are not in the files. Use a secret variable to share its name:';
/** Says which files an import couldn't show, or an export couldn't hold */
export const tellLeftOut = (title: string, items: string[]) => {
  if (items.length) toast(`${title}\n${items.join('\n')}`, { duration: 10000 });
};

const Current = ({ isCurrent }: { isCurrent: boolean }) => <Check className={cn(!isCurrent && 'invisible')} aria-hidden={!isCurrent} />;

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
      tellLeftOut('Not in the files, because other clients can\'t read it:', leftOut);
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
          <DropdownMenuItem key={id} onClick={() => switchWorkspace(id)}><Current isCurrent={id === workspace.id} /> <span className="truncate">{name}</span></DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={create}><Plus /> New workspace</DropdownMenuItem>
        <DropdownMenuItem onClick={importZip}><Upload /> Import workspace</DropdownMenuItem>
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
      <DropdownMenuContent align="end" className="w-56">
        {environments.map(({ name }) => (
          <DropdownMenuItem key={name} onClick={() => setActiveEnvironment(name)}><Current isCurrent={name === activeEnvironment} /> <span className="truncate">{name}</span></DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onManage}><SlidersHorizontal /> Edit environments</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
