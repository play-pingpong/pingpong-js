// Passes messages between the web app and background.js. The manifest puts it on www.playpingpong.app/table and nowhere else.

// Safari can run this twice in one page, and then every request would be sent twice
if (!globalThis.isPassingMessages) addEventListener('message', async ({ source, origin, data }) => {
  if (source !== window || origin !== location.origin || data?.to !== 'pingpong-extension') return;
  // Browsers end a background script that looks idle, even while it waits for a slow server or for a person
  const awake = setInterval(() => chrome.runtime.sendMessage({ type: 'awake' }).catch(() => {}), 10_000);
  let answer;
  try {
    answer = await chrome.runtime.sendMessage(data.message);
  } catch {
    // The extension was updated, switched off or removed while this page was open
    answer = { isGone: true, error: 'The PingPong extension has changed. Reload this page to use it again.' };
  }
  clearInterval(awake);
  postMessage({ to: 'pingpong-app', id: data.id, answer }, location.origin);
});
globalThis.isPassingMessages = true;
