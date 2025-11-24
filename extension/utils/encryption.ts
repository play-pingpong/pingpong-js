/**
 * Encryption utilities for securing sensitive data in history
 * Uses AES-256-GCM encryption with a key derived from user passphrase
 */

import platformAPI from './platformAPI';

// Derive encryption key from user passphrase
async function getEncryptionKeyFromPassphrase(passphrase: string): Promise<CryptoKey> {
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
    
    // Convert to base64 for storage
    return btoa(String.fromCharCode(...combined));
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
    
    // Convert from base64
    const combined = Uint8Array.from(atob(encryptedData), c => c.charCodeAt(0));
    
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

/**
 * Hash passphrase for verification (not for encryption)
 */
export async function hashPassphrase(passphrase: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(passphrase);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check if a passphrase is set
 */
export async function hasPassphrase(): Promise<boolean> {
  const result = await platformAPI.storage.get('passphraseHash');
  return !!result.passphraseHash;
}

/**
 * Verify passphrase against stored hash
 */
export async function verifyPassphrase(passphrase: string): Promise<boolean> {
  const result = await platformAPI.storage.get('passphraseHash');
  if (!result.passphraseHash) return true; // No passphrase set
  
  const hash = await hashPassphrase(passphrase);
  return hash === result.passphraseHash;
}

/**
 * Mask sensitive headers in request data for export
 */
export function maskSensitiveData(data: any): any {
  const sensitiveHeaderPatterns = [
    /^authorization$/i,
    /^api[-_]?key$/i,
    /^x[-_]?api[-_]?key$/i,
    /^auth[-_]?token$/i,
    /^access[-_]?token$/i,
    /^secret/i,
    /^token$/i,
    /^bearer$/i,
    /^cookie$/i,
    /^session/i,
  ];
  
  const isSensitiveHeader = (key: string): boolean => {
    return sensitiveHeaderPatterns.some(pattern => pattern.test(key));
  };
  
  // Deep clone to avoid modifying original
  const masked = JSON.parse(JSON.stringify(data));
  
  // Mask headers
  if (masked.headers) {
    Object.keys(masked.headers).forEach(key => {
      if (isSensitiveHeader(key)) {
        masked.headers[key] = '***REDACTED***';
      }
    });
  }
  
  // Mask auth credentials
  if (masked.auth) {
    if (masked.auth.username) masked.auth.username = '***REDACTED***';
    if (masked.auth.password) masked.auth.password = '***REDACTED***';
    if (masked.auth.token) masked.auth.token = '***REDACTED***';
  }
  
  return masked;
}

/**
 * Check if data contains sensitive information
 */
export function hasSensitiveData(data: any): boolean {
  const sensitiveHeaderPatterns = [
    /^authorization$/i,
    /^api[-_]?key$/i,
    /^x[-_]?api[-_]?key$/i,
    /^auth[-_]?token$/i,
    /^access[-_]?token$/i,
  ];
  
  // Check headers
  if (data.headers) {
    const hasSensitiveHeader = Object.keys(data.headers).some(key =>
      sensitiveHeaderPatterns.some(pattern => pattern.test(key))
    );
    if (hasSensitiveHeader) return true;
  }
  
  // Check auth
  if (data.auth && data.auth.type !== 'none') {
    return true;
  }
  
  return false;
}
