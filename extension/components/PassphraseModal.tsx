import React, { useState } from 'react';
import { Lock, Eye, EyeOff, X, AlertCircle } from 'lucide-react';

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

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}
    >
      <div 
        className="relative w-full max-w-md rounded-lg shadow-xl"
        style={{ backgroundColor: 'var(--bg-primary)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Lock className="w-5 h-5 text-green-500" />
            </div>
            <h2 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h2>
          </div>
          {showSkip && (
            <button
              onClick={handleSkip}
              className="p-1 rounded-md transition-colors hover:bg-gray-700"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 pt-2">
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
            {description}
          </p>

          {error && (
            <div className="flex items-start gap-2 p-3 mb-4 rounded-md bg-red-500/10 border border-red-500/30">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {/* Passphrase Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
              Passphrase
            </label>
            <div className="relative">
              <input
                type={showPassphrase ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter your passphrase"
                className="input-field w-full pr-10"
                autoFocus
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassphrase(!showPassphrase)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300"
                disabled={isSubmitting}
              >
                {showPassphrase ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              Minimum 8 characters. Choose something memorable but secure.
            </p>
          </div>

          {/* Confirm Passphrase Input */}
          {needsConfirmation && (
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                Confirm Passphrase
              </label>
              <input
                type={showPassphrase ? 'text' : 'password'}
                value={confirmPassphrase}
                onChange={(e) => setConfirmPassphrase(e.target.value)}
                placeholder="Re-enter your passphrase"
                className="input-field w-full"
                disabled={isSubmitting}
              />
            </div>
          )}

          {/* Warning for setup mode */}
          {mode === 'setup' && (
            <div className="flex items-start gap-2 p-3 mb-6 rounded-md" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-yellow-500 mb-1">Important!</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  If you forget your passphrase, you will not be able to access your encrypted history. There is no recovery option.
                </p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Processing...' : (mode === 'setup' ? 'Set Passphrase' : mode === 'change' ? 'Change Passphrase' : 'Continue')}
            </button>
            {showSkip && (
              <button
                type="button"
                onClick={handleSkip}
                disabled={isSubmitting}
                className="btn-secondary px-4"
              >
                Skip
              </button>
            )}
          </div>

          {showSkip && (
            <p className="text-xs text-center mt-3" style={{ color: 'var(--text-muted)' }}>
              You can set up encryption later in Settings
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default PassphraseModal;
