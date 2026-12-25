import type { ProjectOAuth2 } from '@pingpong-js/core';
import { allowExtension, fetchAnywhere, getExtension, signInThrough } from './bridge';
import platformAPI from './platformAPI';
import { updateStored } from './stored';

export interface Token {
  access: string;
  id?: string;
  refresh?: string;
  /** Milliseconds since 1970. Without it the server didn't say. */
  expiresAt?: number;
}

export const TOKENS = 'oauthTokens';
/** Tokens belong to what was asked for, so another environment with its own sign-in address has its own */
export const tokenKey = ({ flow, authorizationUrl, accessTokenUrl, credentials, scope }: ProjectOAuth2): string =>
  JSON.stringify([flow, authorizationUrl, accessTokenUrl, credentials?.clientId, scope]);
export const isExpired = ({ expiresAt }: Token): boolean => !!expiresAt && expiresAt < Date.now() + 10_000;

/** Lets a person sign in on a page of the server. Only browser extensions can, so the web app does it through one. */
const identity = (globalThis as any).browser?.identity ?? (globalThis as any).chrome?.identity;
export const canSignIn = (): boolean => !!identity?.launchWebAuthFlow || !!getExtension();
/** The address the server has to know, because it sends the browser there afterwards */
export const redirectUrl = (): string => identity?.getRedirectURL() ?? getExtension()!.redirectUrl;

const changeTokens = (change: (all: Record<string, Token>) => Record<string, Token>) => updateStored<Record<string, Token>>(TOKENS, {}, change);
export const forgetToken = (auth: ProjectOAuth2) => changeTokens((all) => Object.fromEntries(Object.entries(all).filter(([key]) => key !== tokenKey(auth))));

const base64Url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = (): string => base64Url(crypto.getRandomValues(new Uint8Array(32)));

async function askForToken({ accessTokenUrl, credentials = {} }: ProjectOAuth2, fields: Record<string, string | undefined>, url = accessTokenUrl): Promise<Token> {
  if (!url) throw new Error('Auth has no token address');
  const { clientId = '', clientSecret, placement } = credentials;
  const inBody = !clientSecret || placement === 'body';
  const body = new URLSearchParams(Object.entries({ ...fields, ...(inBody && { client_id: clientId, client_secret: clientSecret }) }).filter((entry): entry is [string, string] => !!entry[1]));
  const response = await fetchAnywhere(url, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/x-www-form-urlencoded',
      ...(!inBody && { authorization: `Basic ${btoa(`${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret!)}`)}` }),
    },
    body: body.toString(),
  }).catch(() => {
    throw new Error(`No answer from the token address ${new URL(url).host}`);
  });
  const answer: any = await response.json().catch(() => ({}));
  if (!response.ok || typeof answer.access_token !== 'string') {
    throw new Error(`The token address gave no token: ${[answer.error, answer.error_description].filter(Boolean).join(', ') || `status ${response.status}`}`);
  }
  return {
    access: answer.access_token,
    ...(answer.id_token && { id: answer.id_token }),
    ...(answer.refresh_token && { refresh: answer.refresh_token }),
    ...(Number(answer.expires_in) > 0 && { expiresAt: Date.now() + Number(answer.expires_in) * 1000 }),
  };
}

async function signIn(auth: ProjectOAuth2): Promise<Token> {
  const { authorizationUrl, credentials, scope, pkce } = auth;
  if (!canSignIn()) throw new Error('Signing in needs the PingPong extension. Without it, only the client\'s own secret works.');
  if (!authorizationUrl) throw new Error('Auth has no sign-in address');
  if (pkce?.method && pkce.method !== 'S256') throw new Error(`PKCE with the method ${pkce.method} is not supported`);
  // Few sign-in servers let a web page ask for the token, which comes after signing in
  if (getExtension()?.isAllowed === false) await allowExtension();
  const state = random();
  const verifier = random();
  const redirect_uri = redirectUrl();
  const url = new URL(authorizationUrl);
  const challenge = pkce?.disabled ? {} : {
    code_challenge: base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)))),
    code_challenge_method: 'S256',
  };
  for (const [name, value] of Object.entries({ response_type: 'code', client_id: credentials?.clientId, redirect_uri, scope, state, ...challenge })) if (value) url.searchParams.set(name, value);

  const back: string | undefined = await (identity ? identity.launchWebAuthFlow({ url: url.href, interactive: true }) : signInThrough(url.href)).catch((error: Error) => {
    throw new Error(`The sign-in didn't finish: ${error.message}`);
  });
  const answer = new URL(back ?? redirect_uri).searchParams;
  if (answer.get('error')) throw new Error(`The sign-in was refused: ${[answer.get('error'), answer.get('error_description')].filter(Boolean).join(', ')}`);
  // Otherwise another page could have answered
  if (answer.get('state') !== state || !answer.get('code')) throw new Error('The sign-in gave no valid answer');
  return askForToken(auth, { grant_type: 'authorization_code', code: answer.get('code')!, redirect_uri, ...(!pkce?.disabled && { code_verifier: verifier }) });
}

async function newToken(auth: ProjectOAuth2, old?: Token): Promise<Token> {
  if (old?.refresh) {
    try {
      return { refresh: old.refresh, ...await askForToken(auth, { grant_type: 'refresh_token', refresh_token: old.refresh }, auth.refreshTokenUrl || auth.accessTokenUrl) };
    } catch {
      // It can be used up, and then a new sign-in helps
    }
  }
  if (auth.flow === 'client_credentials') return askForToken(auth, { grant_type: 'client_credentials', scope: auth.scope });
  if (auth.flow === 'authorization_code') return signIn(auth);
  throw new Error(`The OAuth 2.0 flow ${auth.flow} is not supported`);
}

/** Requests that need the same token at the same time wait for one */
const asking = new Map<string, Promise<Token>>();

/** The token to send. Gets one when there is none yet, when it ended, or when a new one is asked for. */
export async function getToken(auth: ProjectOAuth2, isNew = false): Promise<string> {
  const key = tokenKey(auth);
  const { [TOKENS]: all = {} } = await platformAPI.storage.get(TOKENS);
  let token: Token | undefined = all[key];
  if (!token || isNew || isExpired(token)) {
    if (!isNew && !token && auth.settings?.autoFetchToken === false) throw new Error('There is no token yet. Get one under Auth.');
    let next = asking.get(key);
    if (!next) {
      next = newToken(auth, isNew ? undefined : token).then(async (found) => {
        await changeTokens((current) => ({ ...current, [key]: found }));
        return found;
      }).finally(() => asking.delete(key));
      asking.set(key, next);
    }
    token = await next;
  }
  if (auth.tokenConfig?.source !== 'id_token') return token.access;
  if (!token.id) throw new Error('The token address gave no id_token');
  return token.id;
}
