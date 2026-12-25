/**
 * Encryption utilities for securing sensitive data in history
 * Uses AES-256-GCM encryption with a key derived from user passphrase
 */

import { fromBase64, toBase64 } from './bytes';

// Deriving a key is slow on purpose, so the last one is kept while a whole history is read
let lastKey: { passphrase: string; key: Promise<CryptoKey> } | undefined;
function getEncryptionKeyFromPassphrase(passphrase: string): Promise<CryptoKey> {
  if (lastKey?.passphrase !== passphrase) lastKey = { passphrase, key: deriveKey(passphrase) };
  return lastKey.key;
}

async function deriveKey(passphrase: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const passphraseData = enc.encode(passphrase);
  
  // Import passphrase as raw key material
  const baseKey = await crypto.subtle.importKey(
    'raw',
    passphraseData,
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  // Derive a strong AES-GCM key using PBKDF2
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode('PingPong-History-Salt-v2'), // Static salt for consistency
      iterations: 100000,
      hash: 'SHA-256'
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
  
  return key;
}

/**
 * Encrypt data using AES-256-GCM with user passphrase
 */
export async function encryptData(data: string, passphrase: string): Promise<string> {
  try {
    const key = await getEncryptionKeyFromPassphrase(passphrase);
    const enc = new TextEncoder();
    const dataBuffer = enc.encode(data);
    
    // Generate random IV for this encryption
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    // Encrypt the data
    const encryptedBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      dataBuffer
    );
    
    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encryptedBuffer.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encryptedBuffer), iv.length);
    
    return toBase64(combined);
  } catch (error) {
    console.error('Encryption failed:', error);
    throw new Error('Failed to encrypt data');
  }
}

/**
 * Decrypt data using AES-256-GCM with user passphrase
 */
export async function decryptData(encryptedData: string, passphrase: string): Promise<string> {
  try {
    const key = await getEncryptionKeyFromPassphrase(passphrase);
    
    const combined = fromBase64(encryptedData);
    
    // Extract IV and encrypted data
    const iv = combined.slice(0, 12);
    const data = combined.slice(12);
    
    // Decrypt
    const decryptedBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      data
    );
    
    // Convert back to string
    const dec = new TextDecoder();
    return dec.decode(decryptedBuffer);
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Failed to decrypt data');
  }
}

const CHECK = 'PingPong';

/** What is stored to recognize a passphrase: text that only it can decrypt, so guessing is as slow as for the history itself */
export const passphraseCheck = (passphrase: string): Promise<string> => encryptData(CHECK, passphrase);

/** Older versions stored a plain SHA-256 of the passphrase, which is quick to guess */
export const isOlderCheck = (check: string): boolean => /^[0-9a-f]{64}$/.test(check);

export async function verifyPassphrase(passphrase: string, check: string): Promise<boolean> {
  if (!isOlderCheck(check)) return decryptData(check, passphrase).then((text) => text === CHECK, () => false);
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(passphrase)));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('') === check;
}
