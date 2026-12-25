import { useSyncExternalStore } from 'react';
import { getExtension, onExtensionChange } from '../utils/bridge';

/** The PingPong extension, when the web app found it */
export const useExtension = () => useSyncExternalStore(onExtensionChange, getExtension);
