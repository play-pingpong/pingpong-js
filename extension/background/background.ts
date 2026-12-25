// Opens PingPong from the toolbar button: in the browser's side panel, or in a tab where there is none.
// Browsers load this as one plain file, so don't import anything here.
declare const browser: { sidebarAction?: { toggle(): Promise<void> } } | undefined;

if (chrome.sidePanel) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true })
    .catch((error) => console.error('Failed to set up the side panel:', error));
} else {
  (chrome.action ?? chrome.browserAction).onClicked.addListener(() => {
    // Firefox only opens its sidebar directly from the click, so nothing may come before this
    if (typeof browser !== 'undefined' && browser?.sidebarAction) browser.sidebarAction.toggle();
    else chrome.tabs.create({ url: chrome.runtime.getURL('index.html') });
  });
}

export {};
