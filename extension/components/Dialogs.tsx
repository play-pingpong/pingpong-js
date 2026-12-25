import React, { useEffect, useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from './ui/alert-dialog';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';

type Question =
  | { kind: 'confirm'; title: string; description: string; action: string; isSafe?: boolean; answer: (yes: boolean) => void }
  | { kind: 'text'; title: string; label: string; action: string; value?: string; answer: (text: string | null) => void };

let show: ((question: Question) => void) | undefined;

/** Asks before something that can't be undone */
export const confirm = (question: { title: string; description: string; action: string; isSafe?: boolean }): Promise<boolean> =>
  new Promise((answer) => show?.({ kind: 'confirm', ...question, answer }));

/** Asks for a name. Gives null when the person changes their mind. */
export const askText = (question: { title: string; label: string; action: string; value?: string }): Promise<string | null> =>
  new Promise((answer) => show?.({ kind: 'text', ...question, answer }));

/** Shows the questions that `confirm` and `askText` ask. The app has one of these. */
export function Dialogs() {
  const [question, setQuestion] = useState<Question | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [text, setText] = useState('');
  useEffect(() => {
    show = (next) => {
      setQuestion(next);
      setText(next.kind === 'text' ? next.value ?? '' : '');
      setIsOpen(true);
    };
    return () => {
      show = undefined;
    };
  }, []);

  if (!question) return null;
  if (question.kind === 'confirm') {
    const answer = (yes: boolean) => {
      setIsOpen(false);
      question.answer(yes);
    };
    return (
      <AlertDialog open={isOpen} onOpenChange={(open) => !open && answer(false)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{question.title}</AlertDialogTitle>
            <AlertDialogDescription>{question.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant={question.isSafe ? 'default' : 'destructive'} onClick={() => answer(true)}>{question.action}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    );
  }
  const answer = (value: string | null) => {
    setIsOpen(false);
    question.answer(value);
  };
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && answer(null)}>
      <DialogContent>
        <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); if (text.trim()) answer(text.trim()); }}>
          <DialogHeader>
            <DialogTitle>{question.title}</DialogTitle>
          </DialogHeader>
          <label className="grid gap-1.5">
            {question.label}
            <Input autoFocus value={text} onChange={(event) => setText(event.target.value)} onFocus={(event) => event.target.select()} />
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => answer(null)}>Cancel</Button>
            <Button type="submit" disabled={!text.trim()}>{question.action}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
