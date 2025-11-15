# Security & Privacy

## 🔐 Data Encryption

0xPingPong implements **user-passphrase-based AES-256-GCM encryption** to protect sensitive data stored in your browser.

### What's Encrypted

All request history is encrypted before being stored (when passphrase is set), including:
- API keys and tokens
- Authorization headers
- Basic authentication credentials (username/password)
- Bearer tokens
- Request and response data

### How Encryption Works

1. **Passphrase Setup**: On first launch, you can set a passphrase (optional but recommended):
   - Minimum 8 characters
   - Used to derive encryption keys
   - Never stored in plain text
   - Only SHA-256 hash stored for verification

2. **Key Derivation**: Your passphrase is transformed into an encryption key using:
   - PBKDF2 key derivation with 100,000 iterations
   - SHA-256 hashing
   - Static salt for cross-browser compatibility
   - Results in a 256-bit AES-GCM key

3. **Encryption**: Data is encrypted using AES-256-GCM with:
   - 256-bit key length derived from your passphrase
   - Random 12-byte IV (Initialization Vector) for each encryption
   - Authenticated encryption (prevents tampering)

4. **Storage**:
   - **Local Storage**: All history (encrypted) stored in `chrome.storage.local` (up to 10MB)
   - **Sync Storage**: Last 15 requests (encrypted) automatically synced via `chrome.storage.sync`
   - Works across multiple Chrome browsers with same passphrase

5. **Decryption**: Data is automatically decrypted when:
   - Viewing history (if you've set a passphrase in current session)
   - Loading a request from history
   - Exporting data (requires passphrase entry, then data is masked)

### Security Guarantees

✅ **Cross-browser compatibility**
- Same passphrase works across all your Chrome browsers
- Last 15 requests automatically sync via Chrome Sync
- Import/export works between browsers

✅ **Your data is as secure as your passphrase**
- Encryption keys are derived from YOUR passphrase
- Strong passphrase = strong encryption
- No data is sent to external servers
- All processing happens locally in your browser

✅ **Protected against unauthorized access**
- Without your passphrase, encrypted data cannot be read
- Even with access to browser storage files, data remains encrypted
- Passphrase never stored in plain text

✅ **Export protection**
- Export requires passphrase entry
- All sensitive information is automatically masked in exports
- API keys, tokens, and passwords are replaced with `***REDACTED***`

## 🛡️ What We DO NOT Store

- No cloud sync
- No external server communication
- No telemetry or analytics
- No user tracking

## ⚠️ Security Limitations

### What encryption CAN protect against:
- Unauthorized access to browser storage files
- Accidental exposure of exported files
- Data breaches if storage files are obtained
- Access from other users on shared computers

### What encryption CANNOT protect against:
- **Malware with browser access**: If malware has access to your browser's running process, it can access decrypted data
- **Physical device access while extension is running**: If someone has access to your device while you're logged in, they can use the extension
- **Forgotten passphrase**: There is NO recovery option if you forget your passphrase
- **Weak passphrases**: Short or common passphrases can be brute-forced

## 🔒 Best Practices

1. **Choose a strong passphrase**: Use at least 12 characters with mix of letters, numbers, and symbols
2. **Remember your passphrase**: Store it securely (password manager) - there is NO recovery option
3. **Use secure devices**: Keep your operating system and browser up to date
4. **Lock your computer**: When away from your device, lock the screen
5. **Review exports**: Check exported files before sharing (sensitive data is masked)
6. **Clear history regularly**: Use the "Clear All Data" button in Settings if you no longer need old requests
7. **Same passphrase for sync**: Use the same passphrase on all browsers to access synced history

## 📋 Sensitive Data Detection

The following headers and fields are automatically masked when exporting:

- `Authorization`
- `API-Key` / `X-API-Key`
- `Auth-Token` / `Access-Token`
- `Token` / `Bearer`
- `Cookie`
- `Session*`
- `Secret*`
- Basic Auth username and password
- Bearer tokens

## 🔄 Data Management

### Set Passphrase
Settings → Security & Privacy → Set Passphrase

- First-time setup shown on extension launch (can skip)
- Can be set later in Settings
- Minimum 8 characters required
- **Cannot be recovered if forgotten**

### Remove Passphrase
Settings → Security & Privacy → Remove

- Decrypts all history and stores unencrypted
- History remains accessible without passphrase
- Can set a new passphrase anytime

### Clear History
Settings → Data Management → Clear All Data

This permanently deletes all stored data including:
- Request history (local and synced)
- Settings
- Passphrase hash

### Export Data
Settings → Data Management → Export Data

Exports all settings and history with:
- **Requires passphrase entry** (if set)
- Automatic decryption of stored data
- Automatic masking of sensitive fields
- Human-readable JSON format
- Filename includes date: `0xPingPong-data-MASKED-YYYY-MM-DD.json`

### Import Data
Settings → Data Management → Import Data

Imports previously exported data:
- Validates JSON format
- Restores settings and history
- Requires extension reload after import
- Use same passphrase to access encrypted imports

### Chrome Sync
Automatic (no configuration needed)

- Last 15 requests automatically sync across browsers
- Requires same passphrase on each browser
- Uses `chrome.storage.sync` (encrypted)
- Must be signed into Chrome to sync

## 📞 Reporting Security Issues

If you discover a security vulnerability, please:

1. **Do NOT** open a public GitHub issue
2. Email: [security@0xdps.xyz](mailto:security@0xdps.xyz)
3. Include:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if available)

We'll respond within 48 hours and work with you to address the issue.

## 📄 License

This security implementation is part of the MIT-licensed 0xPingPong project.

---

**Remember**: Security is only as strong as your weakest link. Keep your device secure, use strong passwords, and stay vigilant!
