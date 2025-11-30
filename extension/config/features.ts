/**
 * Feature Flags
 * 
 * Control which features are enabled/disabled in the extension.
 * Change these flags to enable/disable features without removing code.
 */

export const FEATURES = {
  /**
   * PWA Installation
   * 
   * Controls whether the PWA installation banner and settings are shown.
   * 
   * To enable PWA installation:
   * 1. Set this to true
   * 2. Deploy your PWA to a hosting service (Netlify, Vercel, GitHub Pages)
   * 3. Update the PWA URL in:
   *    - extension/pages/App.tsx (InstallPWABanner pwaUrl prop)
   *    - extension/components/SettingsPanel.tsx (Open PWA button)
   *    - extension/components/InstallPWABanner.tsx (default pwaUrl)
   */
  PWA_INSTALLATION: false, // Change to true when ready to enable
  
  // Add more feature flags here as needed
  // COLLECTION_RUNNER: true,
  // ASSERTIONS: true,
  // etc.
} as const;

export default FEATURES;

