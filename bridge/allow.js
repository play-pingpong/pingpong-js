// Only for Firefox and Safari, see askInTab in background.js. It goes on when this tab closes.

const server = new URLSearchParams(location.search).get('server');
if (server) {
  document.getElementById('all').hidden = true;
  document.getElementById('one').hidden = false;
  document.getElementById('name').textContent = new URL(server).hostname;
}

const close = async () => chrome.tabs.remove((await chrome.tabs.getCurrent()).id);

document.getElementById('allow').addEventListener('click', () => {
  // The browser asks once more, and a no there leaves this page open
  chrome.permissions.request({ origins: [server ?? '*://*/*'] }).then((isAllowed) => isAllowed && close());
});
document.getElementById('close').addEventListener('click', close);
