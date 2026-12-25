import { useEffect, useState } from 'react';
import { isWebApp } from '../utils/bridge';
import { nearbyOf } from '../utils/nearby';

/**
 * Whether the browser lets this page reach a server on this computer or in its network. It asks the person first, and
 * a request waits for the answer. Gives null for all other servers, and in browsers that don't ask.
 */
export function useLocalAccess(origin?: string): { place: string; state: PermissionState } | null {
  const nearby = isWebApp && origin ? nearbyOf(origin) : null;
  const [state, setState] = useState<PermissionState | null>(null);
  const name = nearby?.permission;
  useEffect(() => {
    setState(null);
    if (!name) return;
    let status: PermissionStatus | undefined;
    let isCurrent = true;
    const show = () => setState(status!.state);
    navigator.permissions?.query({ name: name as PermissionName }).then((found) => {
      if (!isCurrent) return;
      status = found;
      status.addEventListener('change', show);
      show();
    }, () => { /* This browser has no such permission */ });
    return () => {
      isCurrent = false;
      status?.removeEventListener('change', show);
    };
  }, [name]);
  return nearby && state ? { place: nearby.place, state } : null;
}
