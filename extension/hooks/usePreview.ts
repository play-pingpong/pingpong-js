import { useEffect, useState } from 'react';
import { useApp } from '../contexts/AppContext';
import { toRequest, type RequestData } from '../utils/draft';
import { previewRequest, type Preview } from '../utils/send';
import type { RequestTab } from './useTabs';

/** What a request would send now from a place in a collection. Secret values are hidden. */
export function usePreviewOf(data: RequestData, { collectionId, requestId, folderId }: { collectionId?: string; requestId?: string; folderId?: string }): Preview {
  const { environments, activeEnvironment, placeOf } = useApp();
  const { collection, saved } = placeOf(collectionId, activeEnvironment);
  const [preview, setPreview] = useState<Preview>({});
  const request = JSON.stringify(data);

  useEffect(() => {
    let isCurrent = true;
    const timer = setTimeout(async () => {
      const next = await previewRequest(JSON.parse(request), {
        collection, requestId, folderId, environments, activeEnvironment,
        saved: Object.fromEntries(Object.entries(saved).map(([name, { value }]) => [name, value])),
      });
      if (isCurrent) setPreview(next);
    }, 150);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [request, collection, requestId, folderId, environments, activeEnvironment, saved]);
  return preview;
}

/** The same for a tab. The body isn't part of it, and it can be long. */
export const usePreview = ({ draft, collectionId, requestId }: RequestTab): Preview =>
  usePreviewOf({ ...toRequest({ ...draft, bodyType: 'none' }), assertions: [], actions: [] }, { collectionId, requestId });
