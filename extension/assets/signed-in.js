// The sign-in page of a server sends people here, with a code in the address. The app waits for it, see utils/signIn.ts.
new BroadcastChannel('pingpong-sign-in').postMessage(location.search);
window.close();
