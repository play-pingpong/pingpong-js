import React, { useState } from 'react';
import { X, Download } from 'lucide-react';
import { parseCurl, ParsedCurl } from '../utils/curlParser';
import toast from 'react-hot-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Button } from './ui/button';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';

interface CurlImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (parsed: ParsedCurl) => void;
}

const CurlImportModal: React.FC<CurlImportModalProps> = ({ isOpen, onClose, onImport }) => {
  const [curlText, setCurlText] = useState('');

  const handleImport = () => {
    if (!curlText.trim()) {
      toast.error('Please paste a curl command');
      return;
    }

    try {
      const parsed = parseCurl(curlText);
      if (!parsed.url) {
        toast.error('Could not find URL in curl command');
        return;
      }
      onImport(parsed);
      setCurlText('');
      onClose();
      toast.success('Curl imported successfully!');
    } catch (error) {
      console.error('Error parsing curl:', error);
      toast.error('Error parsing curl command');
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Download className="w-5 h-5 text-primary" />
            Import curl Command
          </DialogTitle>
        </DialogHeader>

        {/* Content */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              Paste your curl command
            </label>
            <Textarea
              value={curlText}
              onChange={(e) => setCurlText(e.target.value)}
              placeholder="Example: curl -X GET 'https://api.mockly.codes/users?id=123' -H 'Authorization: Bearer token' -H 'Content-Type: application/json'"
              className="h-40 font-mono text-sm"
            />
            <p className="text-xs mt-2 text-muted-foreground">
              Supports: URL, Method (-X), Headers (-H), Query parameters, Request body (-d), Basic auth (-u)
            </p>
          </div>

          {/* Preview */}
          {curlText && (
            <div className="rounded p-4 bg-background border">
              <p className="text-xs mb-2 text-muted-foreground">Preview:</p>
              <div className="text-xs space-y-1 font-mono text-foreground">
                {(() => {
                  try {
                    const parsed = parseCurl(curlText);
                    return (
                      <>
                        <div><span className="text-amber-500 dark:text-amber-400">Method:</span> {parsed.method}</div>
                        <div><span className="text-amber-500 dark:text-amber-400">URL:</span> {parsed.url || 'Not found'}</div>
                        {Object.keys(parsed.headers).length > 0 && (
                          <div><span className="text-amber-500 dark:text-amber-400">Headers:</span> {Object.keys(parsed.headers).length} header(s)</div>
                        )}
                        {Object.keys(parsed.params).length > 0 && (
                          <div><span className="text-amber-500 dark:text-amber-400">Params:</span> {Object.keys(parsed.params).length} param(s)</div>
                        )}
                        {parsed.body && (
                          <div><span className="text-amber-500 dark:text-amber-400">Body:</span> Present</div>
                        )}
                      </>
                    );
                  } catch {
                    return <div className="text-destructive">Invalid curl format</div>;
                  }
                })()}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <DialogFooter>
          <Button
            onClick={onClose}
            variant="secondary"
          >
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={!curlText.trim()}
          >
            Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CurlImportModal;
