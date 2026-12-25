import React, { useState } from 'react';
import { fromCurl } from '../utils/curl';
import type { Draft } from '../utils/draft';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';

/** Fills in a request from a cURL command */
export default function CurlDialog({ isOpen, onClose, onImport }: { isOpen: boolean; onClose: () => void; onImport: (changes: Partial<Draft>) => void }) {
  const [text, setText] = useState('');
  const [isWrong, setIsWrong] = useState(false);
  const submit = () => {
    const draft = fromCurl(text);
    setIsWrong(!draft);
    if (!draft) return;
    onImport(draft);
    setText('');
    onClose();
  };
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Import cURL</DialogTitle>
          <DialogDescription>Replaces what is in this tab. You can also paste a command straight into the address.</DialogDescription>
        </DialogHeader>
        <textarea
          autoFocus
          aria-label="cURL command"
          aria-invalid={isWrong}
          className="h-40 resize-none rounded-md border border-input bg-transparent p-3 font-mono text-[13px] outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
          placeholder="curl https://api.example.com/users"
          spellCheck={false}
          value={text}
          onChange={(event) => { setText(event.target.value); setIsWrong(false); }}
          onKeyDown={(event) => (event.metaKey || event.ctrlKey) && event.key === 'Enter' && submit()}
        />
        {isWrong && <p role="alert" className="text-destructive">This has to start with curl and contain an address.</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button disabled={!text.trim()} onClick={submit}>Import</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
