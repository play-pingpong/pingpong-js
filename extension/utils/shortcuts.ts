// Firefox opens a private window with Cmd+Shift+P, and a page never sees it
const isFirefox = /Firefox\//.test(globalThis.navigator?.userAgent ?? '');

/** Keys for the whole app, all with Cmd on a Mac and Ctrl elsewhere */
export const SHORTCUTS = [
  { id: 'send', label: 'Send the request', key: 'Enter', shift: false },
  { id: 'save', label: 'Save the request', key: 's', shift: false },
  { id: 'address', label: 'Go to the address', key: 'k', shift: false },
  { id: 'palette', label: 'Search everything', key: isFirefox ? 'j' : 'p', shift: !isFirefox },
  { id: 'environments', label: 'Open environments', key: 'e', shift: false },
  { id: 'settings', label: 'Open settings', key: 's', shift: true },
] as const;
export type ShortcutId = (typeof SHORTCUTS)[number]['id'];

export const isMac = /Mac/i.test(globalThis.navigator?.platform ?? '');

export function keysOf(id: ShortcutId): string {
  const { key, shift } = SHORTCUTS.find((shortcut) => shortcut.id === id)!;
  const name = key.length > 1 ? key : key.toUpperCase();
  return isMac ? `⌘${shift ? '⇧' : ''}${key === 'Enter' ? '↵' : name}` : `Ctrl+${shift ? 'Shift+' : ''}${name}`;
}

export const shortcutOf = (event: KeyboardEvent): ShortcutId | undefined =>
  (isMac ? event.metaKey : event.ctrlKey) && !event.altKey
    ? SHORTCUTS.find(({ key, shift }) => shift === event.shiftKey && key.toLowerCase() === event.key.toLowerCase())?.id
    : undefined;

/** Not counting one that is just fading out */
export const isDialogOpen = (): boolean => !!document.querySelector(':is([role="dialog"], [role="alertdialog"])[data-open]');
