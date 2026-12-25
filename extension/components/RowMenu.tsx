import React from 'react';
import { MoreHorizontal, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';
import { Button } from './ui/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from './ui/context-menu';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';

export type RowAction = { label: string; icon: LucideIcon; onClick: () => void; isDestructive?: boolean } | 'separator';

interface RowMenuProps extends Omit<React.ComponentProps<typeof ContextMenuTrigger>, 'children'> {
  /** What the menu belongs to */
  name: string;
  actions: RowAction[];
  children: React.ReactNode;
}

/** A row in a list, with a menu behind its "…" button and a right click */
export default function RowMenu({ name, actions, children, className, ...props }: RowMenuProps) {
  const items = (Item: typeof ContextMenuItem | typeof DropdownMenuItem, Separator: typeof ContextMenuSeparator | typeof DropdownMenuSeparator) =>
    actions.map((action, index) => {
      if (action === 'separator') return <Separator key={index} />;
      const { label, icon: Icon, onClick, isDestructive } = action;
      return <Item key={label} variant={isDestructive ? 'destructive' : 'default'} onClick={onClick}><Icon /> {label}</Item>;
    });
  return (
    <ContextMenu>
      <ContextMenuTrigger className={cn('group/row relative flex items-center rounded-md', className)} {...props}>
        {children}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="mr-0.5 shrink-0 text-muted-foreground opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100" aria-label={`More for ${name}`} />}>
            <MoreHorizontal />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">{items(DropdownMenuItem, DropdownMenuSeparator)}</DropdownMenuContent>
        </DropdownMenu>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-auto min-w-44">{items(ContextMenuItem, ContextMenuSeparator)}</ContextMenuContent>
    </ContextMenu>
  );
}
