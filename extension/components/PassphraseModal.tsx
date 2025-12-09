import React, { useState } from 'react';
import { Lock, Eye, EyeOff, X, AlertCircle } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';
import { Label } from './ui/label';

interface PassphraseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (passphrase: string) => void | Promise<void>;
  title: string;
  description: string;
  mode: 'setup' | 'enter' | 'change';
  showSkip?: boolean;
}

const PassphraseModal: React.FC<PassphraseModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  title,
  description,
  mode,
  showSkip = false
}) => {
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const needsConfirmation = mode === 'setup' || mode === 'change';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (!passphrase) {
      setError('Passphrase is required');
      return;
    }

    if (passphrase.length < 8) {
      setError('Passphrase must be at least 8 characters');
      return;
    }

    if (needsConfirmation && passphrase !== confirmPassphrase) {
      setError('Passphrases do not match');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(passphrase);
      setPassphrase('');
      setConfirmPassphrase('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Invalid passphrase');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSkip = () => {
    setPassphrase('');
    setConfirmPassphrase('');
    setError('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full bg-secondary">
              <Lock className="w-5 h-5 text-green-500" />
            </div>
            <DialogTitle>{title}</DialogTitle>
          </div>
          <DialogDescription>
            {description}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">

          {error && (
            <div className="flex items-start gap-2 p-3 mb-4 rounded-md bg-red-500/10 border border-red-500/30">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {/* Passphrase Input */}
          <div>
            <Label htmlFor="passphrase">
              Passphrase
            </Label>
            <div className="relative mt-2">
              <Input
                id="passphrase"
                type={showPassphrase ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter your passphrase"
                className="pr-10"
                autoFocus
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassphrase(!showPassphrase)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                disabled={isSubmitting}
              >
                {showPassphrase ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs mt-1 text-muted-foreground">
              Minimum 8 characters. Choose something memorable but secure.
            </p>
          </div>

          {/* Confirm Passphrase Input */}
          {needsConfirmation && (
            <div>
              <Label htmlFor="confirm-passphrase">
                Confirm Passphrase
              </Label>
              <Input
                id="confirm-passphrase"
                type={showPassphrase ? 'text' : 'password'}
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Re-enter your passphrase"
                className="mt-2"
                disabled={isSubmitting}
              />
            </div>
          )}

          {/* Warning for setup mode */}
          {mode === 'setup' && (
            <div className="flex items-start gap-2 p-3 rounded-md bg-secondary">
              <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-500 mb-1">Important!</p>
                <p className="text-xs text-muted-foreground">
                  If you forget your passphrase, you will not be able to access your encrypted history. There is no recovery option.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-col gap-3">
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? 'Processing...' : (mode === 'setup' ? 'Set Passphrase' : mode === 'change' ? 'Change Passphrase' : 'Continue')}
            </Button>
            {showSkip && (
              <Button
                type="button"
                onClick={handleSkip}
                disabled={isSubmitting}
                variant="secondary"
                className="w-full"
              >
                Skip
              </Button>
            )}
            {showSkip && (
              <p className="text-xs text-center text-muted-foreground">
                You can set up encryption later in Settings
              </p>
            )}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PassphraseModal;
