<a href="https://www.playpingpong.app/"><img src="https://www.playpingpong.app/logo.png" alt="PingPong" width="96" height="96"></a>

# PingPong browser extension

The app is a web page, at [www.playpingpong.app/table](https://www.playpingpong.app/table/). This extension does what a page can't:

- **Sends requests** to servers that don't let web pages read their answers (CORS), and to http addresses. The ones for OAuth 2.0 tokens too
- **Side panel**: shows the app next to the page you are on. In Chrome, right-click the toolbar button and choose **Open side panel**. In Firefox, choose PingPong in the sidebar. Safari has no side panel
- **Toolbar button**: opens the app, or goes to the tab that has it

It is for Chrome, Firefox and Safari. There is no build: `pnpm pack:bridge` packs this folder as it is, for all three stores. The texts, pictures and steps for the stores are in [pingpong-website](https://github.com/play-pingpong/pingpong-website/blob/trunk/store/README.md).

| File | What it does |
|---|---|
| `background.js` | Sends the requests |
| `page.js` | Passes messages between the web app and `background.js` |
| `panel.html`, `panel.js` | The side panel, with the web app in it |
| `allow.html`, `allow.js` | Asks for access, only in Firefox and Safari |

The web app's side is in [`extension/utils/bridge.ts`](../extension/utils/bridge.ts). The app works without the extension too, and offers it where it helps.

## What keeps it safe

Whoever controls the web app can send requests through this extension, so it does little by itself:

- It only answers `www.playpingpong.app/table`. No other page can reach it, not even the rest of that website.
- It can't send anything until someone allows it. The browser asks that, and only after a click.
- It never sends the cookies this browser has for a server.
- It only opens `http` and `https` addresses.

## Try it

**Chrome:** open `chrome://extensions`, turn on **Developer mode**, choose **Load unpacked** and pick this folder. It mentions `scripts` and `sidebar_action`, which are for the others.

**Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and pick `manifest.json`. It is gone after a restart. `npx addons-linter bridge` runs Mozilla's check, and its two warnings are about parts that are for Chrome.

**Safari:** `pnpm pack:safari` makes an Xcode project in `builds/safari`. Open it, choose your team under **Signing & Capabilities** for both targets, and run it. That installs the extension. The warnings are about the side panel.

It connects to the web app that is online.

## Different in Firefox and Safari

- In both, a click in the web app doesn't count when an extension asks for access. So a page of the extension opens and asks.
- In Firefox, a page in a frame has its own data. So the sidebar opens the web app itself, and not `panel.html` with a frame.
- In Safari, people give access to one server at a time. It says yes to a question for all servers without asking anyone, and then still refuses each one. So the extension asks for the server of the request, and the web app lets it try each request first.

## After the first upload to a store

- Keep the `gecko` ID in `manifest.json`. Firefox takes another one for a new extension.
- Put the address of its store page in `STORES` in `extension/utils/bridge.ts`. The app then links to it, and stops saying that it is coming soon.
- For Chrome, name its ID in `frame-ancestors` in `extension/manifests/pwa-headers`, as `chrome-extension://<id>`. Until then any extension may show the app in a page.
