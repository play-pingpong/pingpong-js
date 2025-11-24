import React, { createContext, useContext, useState, useEffect } from 'react';
import { hashPassphrase, hasPassphrase, verifyPassphrase } from '../utils/encryption';
import platformAPI from '../utils/platformAPI';

interface PassphraseContextType {
  isPassphraseSet: boolean;
  currentPassphrase: string | null;
  setPassphrase: (passphrase: string) => Promise<void>;
  clearPassphrase: () => Promise<void>;
  updatePassphrase: (oldPassphrase: string, newPassphrase: string) => Promise<void>;
  validatePassphrase: (passphrase: string) => Promise<boolean>;
  requestPassphrase: () => Promise<string | null>;
}

const PassphraseContext = createContext<PassphraseContextType | undefined>(undefined);

export const usePassphrase = () => {
  const context = useContext(PassphraseContext);
  if (!context) {
    throw new Error('usePassphrase must be used within PassphraseProvider');
  }
  return context;
};

export const PassphraseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isPassphraseSet, setIsPassphraseSet] = useState(false);
  const [currentPassphrase, setCurrentPassphrase] = useState<string | null>(null);

  useEffect(() => {
    // Check if passphrase is set on mount
    hasPassphrase().then(setIsPassphraseSet);
  }, []);

  const setPassphrase = async (passphrase: string) => {
    const hash = await hashPassphrase(passphrase);
    await platformAPI.storage.set({ passphraseHash: hash });
    setCurrentPassphrase(passphrase);
    setIsPassphraseSet(true);
  };

  const clearPassphrase = async () => {
    await platformAPI.storage.remove('passphraseHash');
    setCurrentPassphrase(null);
    setIsPassphraseSet(false);
  };

  const updatePassphrase = async (oldPassphrase: string, newPassphrase: string) => {
    const isValid = await verifyPassphrase(oldPassphrase);
    if (!isValid) {
      throw new Error('Current passphrase is incorrect');
    }
    await setPassphrase(newPassphrase);
  };

  const validatePassphrase = async (passphrase: string): Promise<boolean> => {
    return await verifyPassphrase(passphrase);
  };

  const requestPassphrase = async (): Promise<string | null> => {
    // This will be handled by modal in the component
    return currentPassphrase;
  };

  return (
    <PassphraseContext.Provider
      value={{
        isPassphraseSet,
        currentPassphrase,
        setPassphrase,
        clearPassphrase,
        updatePassphrase,
        validatePassphrase,
        requestPassphrase
      }}
    >
      {children}
    </PassphraseContext.Provider>
  );
};
