import React from 'react';
import { X } from 'lucide-react';
import FEATURES from '../config/features';
import { useStored } from '../hooks/useStored';
import platformAPI from '../utils/platformAPI';
import { Button } from './ui/button';

/** Offers the standalone app to people who use the extension. Off until FEATURES.PWA_INSTALLATION is set. */
export default function InstallPWABanner({ pwaUrl }: { pwaUrl: string }) {
  const dismissed = useStored('pwa-install-banner-dismissed', false);
  const isExtension = typeof chrome !== 'undefined' && !!chrome.runtime?.id;
  if (!FEATURES.PWA_INSTALLATION || !isExtension || dismissed.isLoading || dismissed.value) return null;
  return (
    <div className="flex items-center gap-2 border-b bg-muted px-4 py-2">
      <p className="mr-auto">PingPong also works as an app in its own window, even offline.</p>
      <Button size="sm" onClick={() => platformAPI.tabs.create({ url: pwaUrl })}>Install</Button>
      <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={() => dismissed.update(() => true)}><X /></Button>
    </div>
  );
}
