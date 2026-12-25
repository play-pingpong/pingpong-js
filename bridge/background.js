// Does what a web page can't: sends requests to any server, and opens sign-in pages.
// It only answers the PingPong web app, whose messages come through page.js.

const APP = 'https://www.playpingpong.app/table/';
const ALL_SERVERS = { origins: ['*://*/*'] };
// Chrome passes on messages of up to 64 MB, and base64 makes everything a third longer
const MOST_BYTES = 45_000_000;

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') chrome.tabs.create({ url: APP });
});

chrome.action.onClicked.addListener(async () => {
  const [open] = await chrome.tabs.query({ url: `${APP}*` });
  if (!open) return chrome.tabs.create({ url: APP });
  await chrome.tabs.update(open.id, { active: true });
  await chrome.windows.update(open.windowId, { focused: true });
});

const isAllowed = () => chrome.permissions.contains(ALL_SERVERS);

/** Requests on their way, so that they can be stopped */
const sending = new Map();

const answers = {
  hello: async () => ({ version: chrome.runtime.getManifest().version, isAllowed: await isAllowed(), redirectUrl: chrome.identity.getRedirectURL() }),
  // The browser asks the person, and only right after a click
  allow: async (_, sender) => ({ isAllowed: await (chrome.sidebarAction ? askInTab(sender) : chrome.permissions.request(ALL_SERVERS)) }),
  signIn: async ({ url }) => ({ url: await chrome.identity.launchWebAuthFlow({ url: webAddress(url), interactive: true }) }),
  stop: async ({ request }) => {
    sending.get(request)?.abort();
    return {};
  },
  send,
};

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (!sender.url?.startsWith(APP) || !Object.hasOwn(answers, message?.type)) return;
  // Browsers end a background script that looks idle, even while it waits for a slow server or for a person
  const awake = setInterval(() => chrome.runtime.getPlatformInfo(), 20_000);
  answers[message.type](message, sender).then(reply, (error) => reply({ error: error.message })).finally(() => clearInterval(awake));
  return true; // The reply comes later
});

/** Firefox doesn't count a click in the web app, so it needs one on a page of the extension */
async function askInTab(sender) {
  const { id } = await chrome.tabs.create({ url: 'allow.html', ...(sender.tab && { openerTabId: sender.tab.id }) });
  await new Promise((resolve) => {
    chrome.tabs.onRemoved.addListener(function onRemoved(closed) {
      if (closed !== id) return;
      chrome.tabs.onRemoved.removeListener(onRemoved);
      resolve();
    });
  });
  return isAllowed();
}

async function send({ request, url, method, headers, body, redirect }) {
  const controller = new AbortController();
  sending.set(request, controller);
  try {
    if (!(await isAllowed())) return { isAllowed: false };
    const response = await fetch(webAddress(url), {
      method,
      headers,
      body: body && fromBase64(body),
      redirect: redirect === 'manual' ? 'manual' : 'follow',
      // Never the cookies this browser has for the server
      credentials: 'omit',
      signal: controller.signal,
    });
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > MOST_BYTES) throw new Error(`The response has ${Math.round(bytes.length / 1e6)} MB. The extension can pass on up to ${MOST_BYTES / 1e6} MB.`);
    return { isAllowed: true, kind: response.type, status: response.status, headers: [...response.headers], body: toBase64(bytes) };
  } finally {
    sending.delete(request);
  }
}

/** An extension could also open files and its own pages, which are nobody else's business */
function webAddress(url) {
  if (!/^https?:$/.test(new URL(url).protocol)) throw new Error('Only http and https addresses work');
  return url;
}

function toBase64(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

const fromBase64 = (text) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
