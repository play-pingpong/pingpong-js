import React, { useState } from 'react';
import { Copy, Eye, EyeOff, Folder, FolderOpen, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useExtension } from '../hooks/useExtension';
import { useStored } from '../hooks/useStored';
import { STORE_URL, allowExtension, isAllowedFor, isWebApp } from '../utils/bridge';
import type { Auth } from '../utils/draft';
import { TOKENS, forgetToken, getToken, isExpired, tokenKey, type Token } from '../utils/oauth';
import { authSources } from '../utils/project';
import type { Preview } from '../utils/send';
import { openSignInWindow, redirectUrl } from '../utils/signIn';
import { namesIn, originOf } from '../utils/variables';
import { Method, formatClock, messageOf } from './bits';
import Choice from './Choice';
import { Button } from './ui/button';
import { Input } from './ui/input';

const AUTH_TYPES = [
  { value: 'none', label: 'No auth' },
  { value: 'inherit', label: 'From its folder or collection' },
  { value: 'bearer', label: 'Bearer token' },
  { value: 'basic', label: 'Basic auth' },
  { value: 'apikey', label: 'API key' },
  { value: 'oauth2', label: 'OAuth 2.0' },
] as const;
export const labelOf = (type: string): string => AUTH_TYPES.find(({ value }) => value === type)?.label ?? type;

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="grid min-w-0 gap-1.5"><span className="text-muted-foreground">{label}</span>{children}</label>
);
const isVariable = (text = ''): boolean => /^\{\{.*\}\}$/.test(text);
/** Text that is hidden while it is typed, unless it only names a variable */
const Field = ({ label, value = '', isSecret, placeholder, onChange }: { label: string; value?: string; isSecret?: boolean; placeholder?: string; onChange: (value: string) => void }) => (
  <Row label={label}>
    <Input className="font-mono" type={isSecret && !isVariable(value) ? 'password' : 'text'} autoComplete="off" spellCheck={false} placeholder={placeholder} value={value} onChange={(event) => onChange(event.target.value)} />
  </Row>
);

/** What the auth is for */
export interface Place { kind: 'request' | 'folder' | 'collection'; collectionId?: string; /** Of the request or folder */ id?: string; name?: string; method?: string }

export default function AuthEditor({ auth, place, preview, onChange }: { auth: Auth; place: Place; preview: Preview; onChange: (auth: Auth) => void }) {
  const change = (changes: Partial<Auth>) => onChange({ ...auth, ...changes });
  return (
    <div className="grid max-w-xl gap-4">
      <Choice
        label="Type of authorization"
        value={auth.type}
        className={place.kind === 'request' ? undefined : 'w-full'}
        // A folder that sets nothing leaves it to what it is in
        options={AUTH_TYPES.filter(({ value }) => value !== (place.kind === 'folder' ? 'none' : place.kind === 'collection' || (!place.collectionId && auth.type !== 'inherit') ? 'inherit' : ''))}
        onChange={(type) => change({ type, ...(type === 'apikey' && { placement: auth.placement ?? 'header' }), ...(type === 'oauth2' && { flow: auth.flow ?? 'authorization_code' }) })}
      />
      {auth.type === 'none' && <p className="text-muted-foreground">{place.kind === 'collection' ? 'Nothing is set for the requests in it.' : 'Sent without credentials.'}</p>}
      {auth.type === 'inherit' && <Inherited place={place} preview={preview} />}
      {auth.type === 'bearer' && <Field label="Token" isSecret value={auth.token} onChange={(token) => change({ token })} />}
      {auth.type === 'basic' && (
        <>
          <Field label="User name" value={auth.username} onChange={(username) => change({ username })} />
          <Field label="Password" isSecret value={auth.password} onChange={(password) => change({ password })} />
        </>
      )}
      {auth.type === 'apikey' && (
        <>
          <Field label="Name" value={auth.key} onChange={(key) => change({ key })} />
          <Field label="Key" isSecret value={auth.value} onChange={(value) => change({ value })} />
          <Choice label="Where to send the key" value={auth.placement ?? 'header'} options={[{ value: 'header', label: 'In a header' }, { value: 'query', label: 'In the address' }]} onChange={(placement) => change({ placement })} />
        </>
      )}
      {auth.type === 'oauth2' && <OAuth auth={auth} preview={preview} onChange={change} />}
      {['bearer', 'basic', 'apikey'].includes(auth.type) && <Origins collectionId={place.collectionId} id={place.id} text={JSON.stringify([auth.token, auth.username, auth.password, auth.key, auth.value])} />}
      {place.kind !== 'request' && !['none', 'inherit'].includes(auth.type) && <Sent auth={auth} preview={preview} />}
    </div>
  );
}

/** Says where the variables in some text come from */
export function Origins({ collectionId, id, text }: { collectionId?: string; id?: string; text: string }) {
  const { environments, placeOf, forgetValue } = useApp();
  const place = placeOf(collectionId);
  const known = namesIn(text).map((name) => [name, originOf(name, { ...place, environments }, id)] as const).filter(([, origin]) => origin);
  if (!known.length) return null;
  return (
    <ul className="grid gap-0.5 text-xs text-muted-foreground">
      {known.map(([name, origin]) => <li key={name}><span className="font-mono text-code-variable">{`{{${name}}}`}</span> {origin}.{place.saved[name] && <> <button type="button" className="rounded-sm text-brand underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => forgetValue(collectionId, name)}>Forget it</button></>}</li>)}
    </ul>
  );
}

function Inherited({ place, preview }: { place: Place; preview: Preview }) {
  const { placeOf, openScreen } = useApp();
  const { collection } = placeOf(place.collectionId);
  if (!collection) return <p className="text-muted-foreground">Save this request in a collection first.</p>;
  const sources = authSources(collection, place.id);
  const used = sources.findIndex(({ auth }) => auth);
  const auth = sources[used]?.auth;
  return (
    <>
      <section className="grid gap-2">
        <h2 className="font-semibold">Where it comes from</h2>
        <ol className="overflow-hidden rounded-md border">
          <li className="flex items-center gap-2 px-3 py-2">{place.method ? <Method method={place.method} className="w-9" /> : <Folder className="size-4 shrink-0 text-muted-foreground" />} <span className="truncate">{place.name}</span> <span className="ml-auto text-muted-foreground">Nothing set</span></li>
          {sources.map(({ id, name, auth }, index) => {
            const isUsed = index === used;
            const isLast = index === sources.length - 1;
            const Icon = isLast ? FolderOpen : Folder;
            return (
              <li key={id} aria-current={isUsed || undefined} className="border-t">
                <button type="button" title={`Open the settings of ${name}`} className={cn('flex w-full items-center gap-2 px-3 py-2 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset', isUsed && 'bg-accent font-medium')} onClick={() => openScreen({ kind: 'collection', collectionId: collection.id, folderId: isLast ? undefined : id })}>
                  <Icon className={cn('size-4 shrink-0', isUsed ? 'text-brand' : 'text-muted-foreground')} /> <span className="truncate">{name}</span>
                  <span className={cn('ml-auto shrink-0', !isUsed && 'text-muted-foreground')}>{auth ? labelOf(auth.type) : 'Nothing set'}</span>
                </button>
              </li>
            );
          })}
        </ol>
        {used < 0 && <p className="text-muted-foreground">None of them sets any, so {place.kind === 'request' ? 'the request is' : 'its requests are'} sent without credentials.</p>}
      </section>
      {auth && <Sent auth={auth as Auth} preview={preview} />}
      {auth && <Origins collectionId={place.collectionId} id={place.id} text={JSON.stringify(auth)} />}
    </>
  );
}

/** The header that some auth becomes. Its value is hidden at first. */
function Sent({ auth, preview }: { auth: Auth; preview: Preview }) {
  const [isShown, setIsShown] = useState(false);
  const name = auth.type === 'apikey' ? auth.key ?? '' : 'Authorization';
  const value = preview.headers?.[name.toLowerCase()];
  if (!value) return preview.error && auth.type !== 'oauth2' ? <p role="status" className="text-warning">{preview.error}</p> : null;
  const [, scheme, rest] = /^(?:(basic|bearer) )?(.*)$/i.exec(value)!;
  return (
    <section className="grid gap-2">
      <h2 className="font-semibold">What is sent</h2>
      <div className="flex items-center gap-2 rounded-md border bg-card py-1 pr-1 pl-3 font-mono text-[13px]">
        <span className="min-w-0 break-all">{name}: {scheme} {isShown ? rest : '\u2022'.repeat(12)}</span>
        <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label={isShown ? 'Hide the value' : 'Show the value'} title={isShown ? 'Hide' : 'Show'} onClick={() => setIsShown(!isShown)}>{isShown ? <EyeOff /> : <Eye />}</Button>
      </div>
    </section>
  );
}

const FLOWS = [
  { value: 'authorization_code', label: 'In the browser, with PKCE' },
  { value: 'client_credentials', label: 'With the client\'s own secret' },
];

function OAuth({ auth, preview, onChange }: { auth: Auth; preview: Preview; onChange: (changes: Partial<Auth>) => void }) {
  const tokens = useStored<Record<string, Token>>(TOKENS, {});
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const { oauth } = preview;
  const extension = useExtension();
  const token = oauth && tokens.value[tokenKey(oauth)];
  const isBrowser = auth.flow === 'authorization_code';
  const renews = !!token?.refresh || !isBrowser;
  const isOver = !!token && isExpired(token);
  const isTokenBlocked = isWebApp && /^No answer from the token address/.test(problem) && !isAllowedFor(oauth?.accessTokenUrl);

  const ask = async () => {
    if (isBrowser) openSignInWindow();
    setIsBusy(true);
    setProblem('');
    try {
      await getToken(oauth!, true);
    } catch (error) {
      setProblem(messageOf(error));
    } finally {
      setIsBusy(false);
    }
  };
  const setCredentials = (changes: NonNullable<Auth['credentials']>) => onChange({ credentials: { ...auth.credentials, ...changes } });

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border bg-card p-3">
        {token && !isOver ? <ShieldCheck className="size-5 shrink-0 text-success" /> : <Lock className="size-5 shrink-0 text-muted-foreground" />}
        <div className="min-w-40 flex-1">
          <p className="font-medium">{!token ? 'No token yet' : isOver ? 'The token has ended' : isBrowser ? 'Signed in' : 'The token is ready'}</p>
          <p className="text-xs text-muted-foreground">
            {!token ? `Sending the request gets one${isBrowser ? ', after you sign in' : ''}.`
              : `${isOver ? '' : token.expiresAt ? `The token ends at ${formatClock(new Date(token.expiresAt).toISOString())}. ` : 'The server didn\'t say when it ends. '}${renews ? 'PingPong gets the next one.' : 'You sign in again after that.'}`}
          </p>
        </div>
        {token && <Button variant="ghost" onClick={() => void forgetToken(oauth!)}>{isBrowser ? 'Sign out' : 'Forget it'}</Button>}
        <Button variant="outline" disabled={isBusy || !oauth} onClick={() => void ask()}><RefreshCw className={isBusy ? 'animate-spin' : ''} /> {token ? 'Get a new token' : 'Get a token'}</Button>
      </div>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      {isTokenBlocked && (
        <div className="grid justify-items-start gap-2">
          <p>Many sign-in servers don't answer web pages (CORS). {extension ? 'The PingPong extension can ask for the token, once you allow it.' : STORE_URL ? 'The PingPong extension can ask for the token.' : 'The PingPong extension can ask for the token. It is coming soon.'}</p>
          {extension && <Button onClick={() => allowExtension(oauth!.accessTokenUrl).then((isAllowed) => isAllowed && setProblem(''), (error) => setProblem(messageOf(error)))}><ShieldCheck /> Allow it</Button>}
          {!extension && STORE_URL && <Button variant="outline" nativeButton={false} render={<a href={STORE_URL} target="_blank" rel="noreferrer" />}>Get the extension</Button>}
        </div>
      )}
      {!oauth && preview.error && <p role="status" className="text-warning">{preview.error}</p>}
      <Row label="How to sign in">
        <Choice label="How to sign in" className="w-full" value={auth.flow ?? ''} options={FLOWS.some(({ value }) => value === auth.flow) ? FLOWS : [...FLOWS, { value: auth.flow ?? '', label: `${auth.flow}, which isn't supported` }]} onChange={(flow) => onChange({ flow })} />
      </Row>
      {isBrowser && <Field label="Sign-in address" placeholder="https://id.example.com/authorize" value={auth.authorizationUrl} onChange={(authorizationUrl) => onChange({ authorizationUrl })} />}
      <Field label="Token address" placeholder="https://id.example.com/token" value={auth.accessTokenUrl} onChange={(accessTokenUrl) => onChange({ accessTokenUrl })} />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(12rem,100%),1fr))] gap-3">
        <Field label="Client ID" value={auth.credentials?.clientId} onChange={(clientId) => setCredentials({ clientId })} />
        <Field label={isBrowser ? 'Client secret, if it has one' : 'Client secret'} isSecret value={auth.credentials?.clientSecret} onChange={(clientSecret) => setCredentials({ clientSecret })} />
      </div>
      <Field label="Scope" placeholder="orders:read orders:write" value={auth.scope} onChange={(scope) => onChange({ scope })} />
      {isBrowser && (
        <div className="grid gap-1.5">
          <span className="text-muted-foreground">Redirect address</span>
          <div className="flex items-center gap-2 rounded-md border bg-card py-1 pr-1 pl-3 font-mono text-[13px]">
            <span className="min-w-0 break-all">{redirectUrl()}</span>
            <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Copy the redirect address" title="Copy" onClick={async () => { await navigator.clipboard.writeText(redirectUrl()); toast.success('Copied'); }}><Copy /></Button>
          </div>
          <span className="text-xs text-muted-foreground">Add this address to your client on the sign-in server.</span>
        </div>
      )}
    </>
  );
}
