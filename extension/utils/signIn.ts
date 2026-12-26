// Signs in on a page of a server and gives the address it sent the person back to. It opens a window for that,
// which comes back to assets/signed-in.html.

/** The address the server has to know, because it sends the browser there afterwards */
export const redirectUrl = (): string => new URL('signed-in', location.origin + location.pathname).href;

let opened: Window | null = null;
/** Browsers only open a window right after a click, and Safari doesn't wait for anything in between. So a click that signs in calls this first. */
export function openSignInWindow(): void {
  opened = window.open('about:blank', '', 'popup,width=520,height=720');
}

export async function signInAt(url: string, state: string): Promise<string> {
  const page = opened ?? window.open('about:blank', '', 'popup,width=520,height=720');
  opened = null;
  if (!page) throw new Error('the browser blocked the window. Choose "Get a token" under Auth, or allow windows for this site');
  page.location.href = url;

  const channel = new BroadcastChannel('pingpong-sign-in');
  let timer: ReturnType<typeof setInterval>;
  return new Promise<string>((resolve, reject) => {
    channel.onmessage = ({ data }) => {
      // Another tab can be signing in too
      if (new URLSearchParams(data).get('state') === state) resolve(redirectUrl() + data);
    };
    // Some sign-in pages cut the tie to this one, and then their window looks closed while someone is in it. Then this page doesn't have the focus.
    timer = setInterval(() => page.closed && document.hasFocus() && reject(new Error('the window was closed')), 1000);
  }).finally(() => {
    clearInterval(timer);
    channel.close();
  });
}
