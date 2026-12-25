import React, { useState } from 'react';
import { Copy, Eye, EyeOff, Folder, FolderOpen, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useStored } from '../hooks/useStored';
import type { RequestTab } from '../hooks/useTabs';
import type { Auth } from '../utils/draft';
import { TOKENS, canSignIn, forgetToken, getToken, isExpired, redirectUrl, tokenKey, type Token } from '../utils/oauth';
import { authSources } from '../utils/project';
import type { Preview } from '../utils/send';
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
const labelOf = (type: string): string => AUTH_TYPES.find(({ value }) => value === type)?.label ?? type;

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

export default function AuthEditor({ tab, preview, onChange }: { tab: RequestTab; preview: Preview; onChange: (auth: Auth) => void }) {
  const { auth } = tab.draft;
  const change = (changes: Partial<Auth>) => onChange({ ...auth, ...changes });
  return (
    <div className="grid max-w-xl gap-4">
      <Choice
        label="Type of authorization"
        value={auth.type}
        options={AUTH_TYPES.filter(({ value }) => value !== 'inherit' || !!tab.collectionId || auth.type === 'inherit')}
        onChange={(type) => change({ type, ...(type === 'apikey' && { placement: auth.placement ?? 'header' }), ...(type === 'oauth2' && { flow: auth.flow ?? (canSignIn ? 'authorization_code' : 'client_credentials') }) })}
      />
      {auth.type === 'none' && <p className="text-muted-foreground">Sent without credentials.</p>}
      {auth.type === 'inherit' && <Inherited tab={tab} preview={preview} />}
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
      {['bearer', 'basic', 'apikey'].includes(auth.type) && <Origins tab={tab} text={JSON.stringify([auth.token, auth.username, auth.password, auth.key, auth.value])} />}
    </div>
  );
}

/** Says where the variables in some text come from */
export function Origins({ tab, text }: { tab: RequestTab; text: string }) {
  const { environments, placeOf, forgetValue } = useApp();
  const place = placeOf(tab.collectionId);
  const known = namesIn(text).map((name) => [name, originOf(name, { ...place, environments })] as const).filter(([, origin]) => origin);
  if (!known.length) return null;
  return (
    <ul className="grid gap-0.5 text-xs text-muted-foreground">
      {known.map(([name, origin]) => <li key={name}><span className="font-mono text-code-variable">{`{{${name}}}`}</span> {origin}.{place.saved[name] && <> <button type="button" className="rounded-sm text-brand underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => forgetValue(tab.collectionId, name)}>Forget it</button></>}</li>)}
    </ul>
  );
}

function Inherited({ tab, preview }: { tab: RequestTab; preview: Preview }) {
  const { placeOf } = useApp();
  const [isShown, setIsShown] = useState(false);
  const { collection } = placeOf(tab.collectionId);
  if (!collection) return <p className="text-muted-foreground">Save this request in a collection first.</p>;
  const sources = authSources(collection, tab.requestId);
  const used = sources.findIndex(({ auth }) => auth);
  const [scheme, ...rest] = (preview.headers?.authorization ?? '').split(' ');
  return (
    <>
      <section className="grid gap-2">
        <h2 className="font-semibold">Where it comes from</h2>
        <ol className="overflow-hidden rounded-md border">
          <li className="flex items-center gap-2 px-3 py-2"><Method method={tab.draft.method} className="w-9" /> <span className="truncate">{tab.name}</span> <span className="ml-auto text-muted-foreground">Nothing set</span></li>
          {sources.map(({ name, auth }, index) => {
            const isUsed = index === used;
            const Icon = index === sources.length - 1 ? FolderOpen : Folder;
            return (
              <li key={index} aria-current={isUsed || undefined} className={cn('flex items-center gap-2 border-t px-3 py-2', isUsed && 'bg-accent font-medium')}>
                <Icon className={cn('size-4 shrink-0', isUsed ? 'text-brand' : 'text-muted-foreground')} /> <span className="truncate">{name}</span>
                <span className={cn('ml-auto shrink-0', !isUsed && 'text-muted-foreground')}>{auth ? labelOf((auth as { type: string }).type) : 'Nothing set'}</span>
              </li>
            );
          })}
        </ol>
        {used < 0 && <p className="text-muted-foreground">None of them sets any, so the request is sent without credentials.</p>}
      </section>
      {scheme && (
        <section className="grid gap-2">
          <h2 className="font-semibold">What is sent</h2>
          <div className="flex items-center gap-2 rounded-md border bg-card py-1 pr-1 pl-3 font-mono text-[13px]">
            <span className="min-w-0 break-all">Authorization: {rest.length ? scheme : ''} {isShown ? rest.join(' ') || scheme : '\u2022'.repeat(12)}</span>
            <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label={isShown ? 'Hide the value' : 'Show the value'} title={isShown ? 'Hide' : 'Show'} onClick={() => setIsShown(!isShown)}>{isShown ? <EyeOff /> : <Eye />}</Button>
          </div>
        </section>
      )}
      {used >= 0 && <Origins tab={tab} text={JSON.stringify(sources[used].auth)} />}
    </>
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
  const token = oauth && tokens.value[tokenKey(oauth)];
  const isBrowser = auth.flow === 'authorization_code';
  const renews = !!token?.refresh || !isBrowser;
  const isOver = !!token && isExpired(token);

  const ask = async () => {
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
        <Button variant="outline" disabled={isBusy || !oauth || (isBrowser && !canSignIn)} onClick={() => void ask()}><RefreshCw className={isBusy ? 'animate-spin' : ''} /> {token ? 'Get a new token' : 'Get a token'}</Button>
      </div>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      {!oauth && preview.error && <p role="status" className="text-warning">{preview.error}</p>}
      {isBrowser && !canSignIn && <p role="status" className="text-warning">Signing in needs the browser extension. The web app can only use the client's own secret.</p>}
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
      {isBrowser && canSignIn && (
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
