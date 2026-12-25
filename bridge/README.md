<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong browser extension

The app is a web page, at [www.playpingpong.app/table](https://www.playpingpong.app/table/). This extension does what a page can't:

- **Sends requests** to servers that don't let web pages read their answers (CORS), and to http addresses
- **Signs in** with OAuth 2.0
- **Side panel**: shows the app next to the page you are on. Right-click the toolbar button and choose **Open side panel**
- **Toolbar button**: opens the app, or goes to the tab that has it

There is no build. What is in this folder is what goes to the store.

| File | What it does |
|---|---|
| `background.js` | Sends the requests and opens sign-in pages |
| `page.js` | Passes messages between the web app and `background.js` |
| `panel.html` | The side panel, with the web app in it |

The web app's side is in [`extension/utils/bridge.ts`](../extension/utils/bridge.ts). The app works without the extension too, and offers it where it helps.

## What keeps it safe

Whoever controls the web app can send requests through this extension, so it does little by itself:

- It only answers `www.playpingpong.app/table`. No other page can reach it, not even the rest of that website.
- It can't send anything until someone allows it. Chrome asks that, and only after a click.
- It never sends the cookies this browser has for a server.
- It only opens `http` and `https` addresses.

## Try it

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Choose **Load unpacked** and pick this folder.

It connects to the web app that is online.

## After the first upload to the store

- Put the address of its store page in `STORE_URL` in `extension/utils/bridge.ts`. The app then links to it, and stops saying that it is coming soon.
- Name its ID in `frame-ancestors` in `extension/manifests/pwa-headers`, as `chrome-extension://<id>`. Until then any extension may show the app in a page.

## Not done yet

Firefox. It should run the same files, but its side panel and the way it asks for access work differently.
