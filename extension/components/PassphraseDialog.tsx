import React, { useEffect, useState } from 'react';
import { Lock, TriangleAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../contexts/AppContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import { messageOf } from './bits';
import { FormRow } from './RequestEditor';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';

export type PassphraseTask = 'unlock' | 'set' | 'change' | 'remove';

const TEXT: Record<PassphraseTask, { title: string; description: string; action: string }> = {
  unlock: { title: 'Unlock history', description: 'Your history is encrypted. Enter your passphrase to read it and to add new requests.', action: 'Unlock' },
  set: { title: 'Encrypt your history', description: 'Requests, responses and open tabs are encrypted on this device.', action: 'Encrypt history' },
  change: { title: 'Change passphrase', description: 'Your history and open tabs are encrypted again with the new passphrase.', action: 'Change passphrase' },
  remove: { title: 'Stop encrypting history', description: 'Your history is decrypted and stays readable on this device without a passphrase.', action: 'Stop encrypting' },
};

/** Opens the history with its passphrase. Gives what went wrong, or nothing. */
export function useUnlock(): (passphrase: string) => Promise<string | undefined> {
  const { reencryptHistory } = useApp();
  const { validatePassphrase, unlock } = usePassphrase();
  return async (passphrase) => {
    try {
      if (!(await validatePassphrase(passphrase))) return 'That isn\'t your passphrase.';
      await unlock(passphrase);
      // Encrypts what was added without the passphrase, such as from a backup or by a page that was sending meanwhile
      await reencryptHistory(null, passphrase);
    } catch (error) {
      return messageOf(error);
    }
  };
}

/** Everything that needs the passphrase of the history */
export default function PassphraseDialog({ task, onClose }: { task: PassphraseTask | null; onClose: () => void }) {
  const { reencryptHistory, reencryptTabs } = useApp();
  const { setPassphrase, clearPassphrase, validatePassphrase } = usePassphrase();
  const openHistory = useUnlock();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [problem, setProblem] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [shown, setShown] = useState<PassphraseTask>('unlock');
  useEffect(() => {
    if (!task) return;
    setShown(task);
    [setCurrent, setNext, setAgain, setProblem].forEach((clear) => clear(''));
  }, [task]);

  const asksCurrent = shown !== 'set';
  const asksNew = shown === 'set' || shown === 'change';
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setProblem('');
    if (asksNew && next.length < 8) return setProblem('Use at least 8 characters.');
    if (asksNew && next !== again) return setProblem('The two passphrases are not the same.');
    setIsBusy(true);
    try {
      if (shown === 'unlock') {
        const wrong = await openHistory(current);
        return wrong ? setProblem(wrong) : onClose();
      }
      if (asksCurrent && !(await validatePassphrase(current))) return setProblem('That isn\'t your passphrase.');
      // The history changes first: if that fails, the passphrase that can read it stays
      await reencryptHistory(asksCurrent ? current : null, asksNew ? next : null);
      await reencryptTabs(asksCurrent ? current : null, asksNew ? next : null);
      if (shown === 'remove') await clearPassphrase();
      else await setPassphrase(next);
      // Encrypts what another page added meanwhile
      if (asksNew) await reencryptHistory(null, next);
      toast.success({ set: 'History encrypted', change: 'Passphrase changed', remove: 'History decrypted' }[shown]);
      onClose();
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setIsBusy(false);
    }
  };

  const field = (label: string, value: string, change: (value: string) => void, isFirst: boolean, isNew: boolean) => (
    <FormRow label={label}><Input type="password" autoFocus={isFirst} autoComplete={isNew ? 'new-password' : 'current-password'} value={value} onChange={(event) => change(event.target.value)} /></FormRow>
  );
  return (
    <Dialog open={!!task} onOpenChange={(open) => !open && !isBusy && onClose()}>
      <DialogContent>
        <form className="grid gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>{TEXT[shown].title}</DialogTitle>
            <DialogDescription>{TEXT[shown].description}</DialogDescription>
          </DialogHeader>
          {asksCurrent && field(shown === 'change' ? 'Current passphrase' : 'Passphrase', current, setCurrent, true, false)}
          {asksNew && field(shown === 'change' ? 'New passphrase' : 'Passphrase', next, setNext, !asksCurrent, true)}
          {asksNew && field('Same passphrase again', again, setAgain, false, true)}
          {asksNew && <p className="flex gap-2.5 rounded-md bg-warning-muted px-3 py-2.5 text-warning"><TriangleAlert className="mt-0.5 size-4 shrink-0" /> Nobody can recover a forgotten passphrase. You would lose the history, but not your collections.</p>}
          {problem && <p role="alert" className="text-destructive">{problem}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={isBusy} onClick={onClose}>{shown === 'unlock' ? 'Not now' : 'Cancel'}</Button>
            <Button type="submit" disabled={isBusy}>{shown === 'set' && <Lock />} {TEXT[shown].action}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
