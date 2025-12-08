import React, { useState } from 'react';
import { X, Download } from 'lucide-react';
import { parseCurl, ParsedCurl } from '../utils/curlParser';
import toast from 'react-hot-toast';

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

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-secondary rounded-lg shadow-xl max-w-2xl w-full transform transition-all">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Download className="w-5 h-5 text-primary-400" />
            <h2 className="text-lg font-semibold text-foreground">Import curl Command</h2>
          </div>
          <button
            onClick={onClose}
            className="transition-colors hover:opacity-70 text-muted-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              Paste your curl command
            </label>
            <textarea
              value={curlText}
              onChange={(e) => setCurlText(e.target.value)}
              placeholder="Example: curl -X GET 'https://api.mockly.codes/users?id=123' -H 'Authorization: Bearer token' -H 'Content-Type: application/json'"
              className="textarea-field h-40"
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
                        <div><span className="text-yellow-400">Method:</span> {parsed.method}</div>
                        <div><span className="text-yellow-400">URL:</span> {parsed.url || 'Not found'}</div>
                        {Object.keys(parsed.headers).length > 0 && (
                          <div><span className="text-yellow-400">Headers:</span> {Object.keys(parsed.headers).length} header(s)</div>
                        )}
                        {Object.keys(parsed.params).length > 0 && (
                          <div><span className="text-yellow-400">Params:</span> {Object.keys(parsed.params).length} param(s)</div>
                        )}
                        {parsed.body && (
                          <div><span className="text-yellow-400">Body:</span> Present</div>
                        )}
                      </>
                    );
                  } catch {
                    return <div className="text-red-400">Invalid curl format</div>;
                  }
                })()}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 p-6 bg-secondary border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-md transition-colors bg-muted text-foreground hover:bg-muted/80"
          >
            Cancel
          </button>
          <button
            onClick={handleImport}
            disabled={!curlText.trim()}
            className="px-4 py-2 text-sm font-medium bg-primary-600 hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-md transition-colors"
          >
            Import
          </button>
        </div>
      </div>
    </div>
  );
};

export default CurlImportModal;
