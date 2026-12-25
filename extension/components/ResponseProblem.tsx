import React, { useEffect, useState } from 'react';
import { Copy, RotateCw, Send, Square } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../contexts/AppContext';
import { useExtension } from '../hooks/useExtension';
import { useLocalAccess } from '../hooks/useLocalAccess';
import type { RequestTab } from '../hooks/useTabs';
import { STORE_URL, allowExtension, isAllowedFor, isSafari, isWebApp } from '../utils/bridge';
import type { ResponseData } from '../utils/draft';
import { nearbyOf } from '../utils/nearby';
import { sendingAround, sendingOf } from '../utils/project';
import { Method, messageOf } from './bits';
import { Button } from './ui/button';
import { Input } from './ui/input';

const Area = ({ title, children, role }: { title: React.ReactNode; children: React.ReactNode; role?: string }) => (
  <div role={role} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
    <div className="m-auto grid w-full max-w-xl justify-items-start gap-4 p-6">
      <h3 className="text-base font-semibold break-words">{title}</h3>
      {children}
    </div>
  </div>
);

/** While a request is on its way */
export function Waiting({ tab, url }: { tab: RequestTab; url?: string }) {
  const { cancel, placeOf } = useApp();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, []);
  const timeout = sendingOf(tab.draft.settings).timeout ?? sendingAround(placeOf(tab.collectionId).collection, tab.requestId).timeout.value;
  const [origin, host] = /^\w+:\/\/([^/?#]+)/.exec(url ?? '') ?? [];
  const access = useLocalAccess(useExtension()?.isAllowed ? undefined : origin);
  return (
    <>
      <div aria-hidden="true" className="h-0.5 shrink-0 overflow-hidden bg-border"><div className="h-full w-1/3 animate-pulse bg-brand" /></div>
      <Area title={`Waiting for ${host ?? 'the response'}`}>
        <p className="text-muted-foreground">
          Sent <span className="tabular-nums">{(Math.max(0, now - (tab.sentAt ?? now)) / 1000).toFixed(1)}</span> seconds ago.
          {timeout > 0 && ` PingPong stops waiting after ${timeout / 1000} seconds.`}
        </p>
        {access?.state === 'prompt' && <p role="status">Your browser asks whether PingPong may reach {access.place}. The request waits until you allow it.</p>}
        <Button variant="outline" onClick={() => cancel(tab.id)}><Square /> Cancel</Button>
      </Area>
    </>
  );
}

/** Why there is no response, and what helps */
export default function ResponseProblem({ tab, error }: { tab: RequestTab; error: NonNullable<ResponseData['error']> }) {
  const { send } = useApp();
  const extension = useExtension();
  const access = useLocalAccess(extension?.isAllowed ? undefined : error.origin);
  if (error.variable) return <MissingValue key={error.variable} tab={tab} name={error.variable} />;
  // Then the browser may be the reason, and the extension helps
  const isBlocked = isWebApp && !isAllowedFor(error.origin);
  const allow = async () => {
    try {
      if (await allowExtension(error.origin)) await send(tab);
    } catch (error) {
      toast.error(messageOf(error));
    }
  };
  const again = <Button onClick={() => void send(tab)}><RotateCw /> Send again</Button>;
  if (!error.origin) {
    return (
      <Area role="alert" title={error.title}>
        <p className="break-words">{error.message}</p>
        {error.title !== 'Not sent' && again}
      </Area>
    );
  }
  return (
    <Area role="alert" title={error.message}>
      <p className="text-muted-foreground">The browser doesn't say why. These are the usual reasons:</p>
      <ul className="grid list-disc gap-2 pl-5">
        {!navigator.onLine && <li>This device is offline.</li>}
        {access && access.state !== 'granted' && <li>The browser hasn't let PingPong reach {access.place}. You can allow it in the settings of this site, next to the address.</li>}
        {isBlocked && error.origin.startsWith('http:') && (isSafari
          ? <li>The address starts with http. Safari doesn't let a web app call those, not even on this computer. Chrome and Firefox do, for servers on this computer.</li>
          : !nearbyOf(error.origin) && <li>The address starts with http. The browser only lets the web app call https addresses, and this computer.</li>)}
        <li>The server isn't running, or it uses another port.</li>
        {error.origin.startsWith('https') && <li>The address starts with https, and the server only has http.</li>}
        {error.origin.startsWith('https') && <li>The server has a certificate that the browser doesn't trust. <a className="text-brand underline underline-offset-4" href={error.origin} target="_blank" rel="noreferrer">Open it in a tab</a> and accept it there.</li>}
        {isBlocked && <li>The server doesn't let web pages read its answers (CORS).</li>}
      </ul>
      {isBlocked && <p>{extension ? 'The PingPong extension can send this request, once you allow it.' : `The PingPong extension can send requests like this one.${STORE_URL ? '' : ' It is coming soon.'}`}</p>}
      <div className="flex flex-wrap gap-2">
        {isBlocked && extension ? <Button onClick={() => void allow()}><RotateCw /> Allow and send again</Button> : again}
        {isBlocked && !extension && STORE_URL && <Button variant="outline" nativeButton={false} render={<a href={STORE_URL} target="_blank" rel="noreferrer" />}>Get the extension</Button>}
        <Button variant="ghost" onClick={async () => { await navigator.clipboard.writeText(`${tab.draft.method} ${tab.draft.url}\n${error.message}`); toast.success('Copied'); }}><Copy /> Copy the details</Button>
      </div>
    </Area>
  );
}

/** Asks for the value of a variable, or gets it from the request that saves it */
function MissingValue({ tab, name }: { tab: RequestTab; name: string }) {
  const { send, sendAfter, saverOf, placeOf, keepInEnvironment, environments } = useApp();
  const [value, setValue] = useState('');
  const { inUse } = placeOf(tab.collectionId);
  const isSecret = environments.find((item) => item.name === inUse)?.variables.some((variable) => variable.key === name && variable.isSecret);
  const saver = saverOf(tab, name);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await keepInEnvironment(tab.collectionId, { [name]: value });
      await send(tab, undefined, { [name]: value });
    } catch (error) {
      toast.error(messageOf(error));
    }
  };
  return (
    <Area role="alert" title={<><span className="font-mono text-code-variable">{`{{${name}}}`}</span> has no value</>}>
      <p className="text-muted-foreground">{inUse} has no value for it{saver ? ', and the request that saves it wasn\'t sent yet' : ''}. Nothing was sent.</p>
      <form className="grid w-full gap-1.5" onSubmit={submit}>
        <label className="text-muted-foreground" htmlFor={`value-of-${name}`}>Value in {inUse}</label>
        <div className="flex flex-wrap gap-2">
          <Input id={`value-of-${name}`} autoFocus className="w-auto min-w-40 flex-1 font-mono" type={isSecret ? 'password' : 'text'} autoComplete="off" spellCheck={false} value={value} onChange={(event) => setValue(event.target.value)} />
          <Button type="submit" disabled={!value}><Send /> Save and send</Button>
        </div>
      </form>
      {saver && (
        <div className="flex w-full flex-wrap items-center gap-2 rounded-md border bg-card p-3">
          <Method method={saver.method} />
          <span className="mr-auto min-w-0 break-words">{saver.name} saves this value.</span>
          <Button variant="outline" onClick={() => void sendAfter(tab, saver)}>Send it first</Button>
        </div>
      )}
    </Area>
  );
}
