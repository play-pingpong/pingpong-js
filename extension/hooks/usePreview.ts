import { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { toRequest } from '../utils/draft';
import { previewRequest, type Preview } from '../utils/send';
import type { RequestTab } from './useTabs';

/** What the request in a tab would send now. Secret values are hidden. */
export function usePreview({ draft, collectionId, requestId }: RequestTab): Preview {
  const { environments, activeEnvironment, placeOf } = useApp();
  const { collection, saved } = placeOf(collectionId, activeEnvironment);
  const [preview, setPreview] = useState<Preview>({});
  // The body isn't part of it, and it can be long
  const request = JSON.stringify({ ...toRequest({ ...draft, bodyType: 'none' }), assertions: [], actions: [] });

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(async () => {
      const next = await previewRequest(JSON.parse(request), {
        collection, requestId, environments, activeEnvironment,
        saved: Object.fromEntries(Object.entries(saved).map(([name, { value }]) => [name, value])),
      });
      if (isCurrent) setPreview(next);
    }, 150);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [request, collection, requestId, environments, activeEnvironment, saved]);
  return preview;
}
