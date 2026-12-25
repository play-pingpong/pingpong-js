// Only for Firefox, see askInTab in background.js. It goes on when this tab closes.

const close = async () => chrome.tabs.remove((await chrome.tabs.getCurrent()).id);

document.getElementById('allow').addEventListener('click', () => {
  // Firefox asks once more, and a no there leaves this page open
  chrome.permissions.request({ origins: ['*://*/*'] }).then((isAllowed) => isAllowed && close());
});
document.getElementById('close').addEventListener('click', close);
