import React, { useState, useEffect } from 'react';
import { Download, X, ExternalLink, Smartphone } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardHeader, CardContent } from './ui/card';
import platformAPI from '../utils/platformAPI';
import FEATURES from '../config/features';

/**
 * InstallPWABanner Component
 * 
 * Shows a banner in the extension UI that allows users to install
 * the PWA (Progressive Web App) version of PingPong as a standalone app.
 * 
 * This only shows when running as a browser extension (not in PWA mode).
 * 
 * Controlled by FEATURES.PWA_INSTALLATION flag in config/features.ts
 */

interface InstallPWABannerProps {
  // URL where the PWA is hosted (e.g., "https://pingpong.yourdomain.com")
  // If not provided, uses a default placeholder
  pwaUrl?: string;
}

const InstallPWABanner: React.FC<InstallPWABannerProps> = ({ 
  pwaUrl = 'https://app.pingpong.codes' // Update this to your actual PWA URL
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isExtension, setIsExtension] = useState(false);

  useEffect(() => {
    const checkPlatformAndDismissStatus = async () => {
      // Check if we're running in extension mode (not PWA)
      const isRunningAsExtension = typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id;
      setIsExtension(!!isRunningAsExtension);

      // Check if user has dismissed the banner
      if (isRunningAsExtension) {
        try {
          const result = await platformAPI.storage.get('pwa-install-banner-dismissed');
          setIsDismissed(!!result['pwa-install-banner-dismissed']);
          
          // Show banner if not dismissed
          if (!result['pwa-install-banner-dismissed']) {
            setIsVisible(true);
          }
        } catch (error) {
          console.error('Failed to check PWA banner dismiss status:', error);
        }
      }
    };

    checkPlatformAndDismissStatus();
  }, []);

  const handleInstallClick = async () => {
    // Open PWA URL in a new tab
    try {
      await platformAPI.tabs.create({ url: pwaUrl });
      
      // Mark as used (but not fully dismissed, in case they want to install later)
      await platformAPI.storage.set({ 'pwa-install-banner-clicked': true });
    } catch (error) {
      console.error('Failed to open PWA URL:', error);
      // Fallback to window.open if platformAPI fails
      window.open(pwaUrl, '_blank');
    }
  };

  const handleDismiss = async () => {
    setIsVisible(false);
    try {
      await platformAPI.storage.set({ 'pwa-install-banner-dismissed': true });
    } catch (error) {
      console.error('Failed to save PWA banner dismiss status:', error);
    }
  };

  const handleLearnMore = () => {
    window.open('https://github.com/yourusername/pingpong-extension#pwa', '_blank');
  };

  // Don't render if:
  // 0. Feature flag is disabled
  // 1. Not running as extension (already in PWA mode)
  // 2. User dismissed the banner
  // 3. Banner is not visible
  if (!FEATURES.PWA_INSTALLATION || !isExtension || isDismissed || !isVisible) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-600 to-purple-600 dark:from-blue-700 dark:to-purple-700 text-white px-4 py-3 relative">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-1">
          <Smartphone className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">
              Install PingPong as a Standalone App
            </p>
            <p className="text-xs opacity-90 mt-0.5">
              Works offline, faster startup, and cross-platform support
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button
            onClick={handleInstallClick}
            className="flex items-center gap-1.5 bg-white text-blue-600 hover:bg-blue-50"
            size="sm"
            title="Open PWA installation page"
          >
            <Download className="w-4 h-4" />
            Install
          </Button>
          
          <Button
            onClick={handleLearnMore}
            variant="ghost"
            size="icon"
            className="text-white hover:text-blue-100 hover:bg-white/10 h-8 w-8"
            title="Learn more about PWA"
            aria-label="Learn more"
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
          
          <Button
            onClick={handleDismiss}
            variant="ghost"
            size="icon"
            className="text-white hover:text-blue-100 hover:bg-white/10 h-8 w-8"
            title="Dismiss"
            aria-label="Dismiss banner"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default InstallPWABanner;

