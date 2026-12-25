import React, { createContext, useContext, useState } from 'react';
import { useStored } from '../hooks/useStored';
import { isOlderCheck, passphraseCheck, verifyPassphrase } from '../utils/encryption';

/** The passphrase of the history. It is only kept while the page is open. */
function usePassphraseState() {
  // Text that recognizes the passphrase, or null when none is set
  const check = useStored<string | null>('passphraseHash', null);
  const [entered, setEntered] = useState<{ passphrase: string; check: string } | null>(null);

  const setPassphrase = async (passphrase: string) => {
    const next = await passphraseCheck(passphrase);
    setEntered({ passphrase, check: next });
    await check.update(() => next);
  };
  return {
    isLoading: check.isLoading,
    isPassphraseSet: !!check.value,
    // When another page sets, changes or removes the passphrase, the one entered here no longer counts
    currentPassphrase: check.value && entered?.check === check.value ? entered.passphrase : null,
    setPassphrase,
    clearPassphrase: () => check.update(() => null),
    validatePassphrase: async (passphrase: string): Promise<boolean> => !check.value || verifyPassphrase(passphrase, check.value),
    /** Keeps a passphrase that was validated, to read the history and add to it */
    unlock: async (passphrase: string) => {
      if (check.value && isOlderCheck(check.value)) await setPassphrase(passphrase);
      else setEntered({ passphrase, check: check.value! });
    },
  };
}

const PassphraseContext = createContext<ReturnType<typeof usePassphraseState> | null>(null);

export function PassphraseProvider({ children }: { children: React.ReactNode }) {
  return <PassphraseContext.Provider value={usePassphraseState()}>{children}</PassphraseContext.Provider>;
}

export function usePassphrase() {
  const context = useContext(PassphraseContext);
  if (!context) throw new Error('usePassphrase must be used within PassphraseProvider');
  return context;
}
