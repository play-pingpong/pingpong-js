// Shows the web app next to the page someone is on, with the same data as in a tab.

const APP = 'https://www.playpingpong.app/table/';

if (chrome.sidebarAction) {
  // Firefox gives a page in a frame data of its own, but its sidebar can show the web app itself
  location.replace(APP);
} else {
  const frame = document.createElement('iframe');
  Object.assign(frame, { src: APP, title: 'PingPong', allow: 'clipboard-read; clipboard-write' });
  document.body.append(frame);
}
