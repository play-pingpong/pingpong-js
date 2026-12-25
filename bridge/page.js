// Passes messages between the web app and background.js. The manifest puts it on www.playpingpong.app/table and nowhere else.

addEventListener('message', async ({ source, origin, data }) => {
  if (source !== window || origin !== location.origin || data?.to !== 'pingpong-extension') return;
  let answer;
  try {
    answer = await chrome.runtime.sendMessage(data.message);
  } catch {
    // The extension was updated, switched off or removed while this page was open
    answer = { isGone: true, error: 'The PingPong extension has changed. Reload this page to use it again.' };
  }
  postMessage({ to: 'pingpong-app', id: data.id, answer }, location.origin);
});
