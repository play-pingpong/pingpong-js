import React, { useRef } from 'react';
import { usePreview } from '../hooks/usePreview';
import { useStored } from '../hooks/useStored';
import type { RequestTab } from '../hooks/useTabs';
import { RequestSections, UrlBar } from './RequestEditor';
import ResponseView from './ResponseView';

const between = (value: number) => Math.min(75, Math.max(25, value));

/** A request and its response: next to each other, or below each other where there is less room */
export default function RequestView({ tab, isNarrow }: { tab: RequestTab; isNarrow: boolean }) {
  // How much of the width the request takes, in percent
  const share = useStored('requestShare', 50);
  const [dragged, setDragged] = React.useState<number | null>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const value = dragged ?? share.value;
  const preview = usePreview(tab);

  if (isNarrow) {
    return (
      <div className="flex h-full flex-col">
        <div className="p-3"><UrlBar tab={tab} isNarrow /></div>
        <RequestSections tab={tab} preview={preview} isNarrow />
        <div className="min-h-64 flex-1"><ResponseView tab={tab} preview={preview} isNarrow /></div>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col">
      <div className="border-b p-3"><UrlBar tab={tab} /></div>
      <div className="@container min-h-0 flex-1">
        <div ref={areaRef} className="grid h-full grid-rows-[1fr_auto_1fr] @2xl:grid-cols-[calc(var(--share)*1%)_auto_minmax(0,1fr)] @2xl:grid-rows-1" style={{ '--share': value } as React.CSSProperties}>
          <div className="min-h-0 min-w-0"><RequestSections tab={tab} preview={preview} /></div>
          <div
            role="separator" aria-orientation="vertical" aria-label="Width of the request" aria-valuenow={Math.round(value)} aria-valuemin={25} aria-valuemax={75} tabIndex={0}
            className="relative h-px bg-border outline-none focus-visible:bg-ring @2xl:h-auto @2xl:w-px @2xl:cursor-col-resize @2xl:after:absolute @2xl:after:inset-y-0 @2xl:after:-left-1 @2xl:after:z-10 @2xl:after:w-2"
            onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
            onPointerMove={(event) => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              const { left, width } = areaRef.current!.getBoundingClientRect();
              setDragged(between(((event.clientX - left) / width) * 100));
            }}
            onPointerUp={() => dragged !== null && void share.update(() => dragged).then(() => setDragged(null))}
            onKeyDown={(event) => {
              const step = { ArrowLeft: -2, ArrowRight: 2 }[event.key];
              if (step) void share.update((current) => between(current + step));
            }}
          />
          <div className="min-h-0 min-w-0"><ResponseView tab={tab} preview={preview} /></div>
        </div>
      </div>
    </div>
  );
}
