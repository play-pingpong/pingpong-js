# Store listing

What the Chrome Web Store, Firefox Add-ons and the App Store ask for, ready to copy. `pnpm pack:bridge` writes the zip file for all three, `builds/pingpong-extension.zip`.

Try the extension once before uploading: see [bridge](../bridge/README.md).

## For all stores

**Name:** PingPong - API Testing Tool

**Short description** (Chrome takes it from the manifest)

```text
Lets the PingPong web app send requests to any server, also to servers that block web pages, and opens it in the side panel.
```

**Description**

```text
PingPong is an API client that runs in your browser. This extension lets it send requests to any server.

What the extension does
• Sends the requests you make in PingPong, also to servers that don't answer web pages (CORS), and to servers on your own computer
• Gets OAuth 2.0 tokens from servers that don't answer web pages
• Shows PingPong in the side panel, next to the page you are working on
• Opens PingPong from the toolbar

What you can do in PingPong
• Send requests with headers, sign-in, files, JSON and GraphQL
• Keep requests in collections and folders, with environments and secret variables
• Check responses, and run a whole collection to see what fails and why
• Bring your collections from Postman and OpenCollection, or paste a cURL command

What is sent, and where
When you press Send or run a collection, the extension sends those requests to the addresses you entered, with everything you put in them, such as headers, tokens and files. They go straight from your device to that server. Nothing is sent to us.

The extension can't send anything until you allow it, and you can take that back at any time. It never adds the cookies of your browser, and it doesn't read the pages you visit.

PingPong has no accounts. Your collections stay in your browser. The app is a web page at www.playpingpong.app/table and also works without the extension, for servers that allow web pages.
```

**Links**

| | |
|---|---|
| Website | `https://www.playpingpong.app` |
| Privacy policy | `https://www.playpingpong.app/privacy` |
| Support | Your own public address. The issues of this repository are private. |

**Pictures:** the five numbered files in this folder, in that order. All are 1280 by 800.

**How to test it** (Chrome: *Test instructions*, Firefox: *Notes to reviewer*)

```text
No account is needed.
1. Install the extension. It opens the PingPong web app, www.playpingpong.app/table.
2. Enter https://example.com and press Send. That server doesn't allow web pages, so PingPong says why there is no answer and offers "Allow and send again".
3. Click it and allow access to all sites. The request is sent again, now through the extension, and the answer appears.
4. The side panel shows the same web app with the same data. Chrome: right-click the toolbar button and choose "Open side panel". Firefox: choose PingPong in the sidebar.
The code is not minified and has no build step.
```

## Chrome Web Store

| Field | Value |
|---|---|
| Category | Developer Tools |
| Language | English |
| Small promo tile | `promo-small-440x280.png` |
| Marquee promo tile | `promo-large-1400x560.png` |
| Remote code | No, I am not using remote code |

**Single purpose**

```text
Sends HTTP requests for the PingPong web app, an API client, to the servers that the user enters there.
```

**Why it needs `sidePanel`**

```text
Shows the PingPong web app in the side panel, so that people can send requests next to the page they are working on.
```

**Why it needs host permissions**

```text
https://www.playpingpong.app/* is our own web app. A content script there passes its messages to the extension, the toolbar button finds the open tab, and the side panel shows the app with the same data as in a tab.

Access to all sites is optional and not given at installation. PingPong is an API client, so the user decides which server a request goes to, and the addresses can't be known in advance. The browser asks for this access only after the user clicks "Allow" in the app. It is used only to send the requests that the user sends, without cookies. No script runs on other sites, and no page is read.
```

**Data usage**

Tick **Authentication information** and **Website content**. The extension keeps neither, but it passes on tokens that people put into their requests, and the answers of the servers. Chrome wants to know about data that is only passed on too. Then confirm the three statements below it, which are all true.

If a reviewer asks: the [user data FAQ](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) says that the limited use rules don't apply to a client that sends data to servers its user specifies.

## Firefox Add-ons

| Field | Value |
|---|---|
| Where | On this site |
| Works with | Firefox, not Firefox for Android |
| Category | Web Development |
| License | MIT License |
| Source code | No. Nothing is minified or built |

**More for the reviewer**, below the test steps

```text
Data: the manifest declares no data collection. The extension only sends the requests that the user sends in the app, as a direct result of pressing "Send" or starting a run, to the server the user entered. It adds no cookies, identifiers or analytics, and nothing goes to us. The listing and the page that asks for access say so.

Sidebar: it opens our web app, www.playpingpong.app/table, as an ordinary web page. That page has no access to the APIs of the extension. page.js passes on five kinds of messages, and background.js checks the sender and the address of every request.

Warnings of the validator: "sidePanel" and "service_worker" are for Chrome, which gets the same files.
```

## App Store, for Safari

It needs a membership in the Apple Developer Program. No Mac is needed: App Store Connect makes the app from the zip file. Safari has no side panel, so leave out the line about it in the description, and `3-side-panel.png`.

1. In App Store Connect, choose **Apps**, **+** and **New App**, with the values below.
2. Open **Users and Access**, **Xcode Cloud**, **Safari Web Extension Packager**, and upload `pingpong-extension.zip`.
3. Try the build with TestFlight, then choose it for the app and submit it.

| Field | Value |
|---|---|
| Platform | macOS. For iOS the app isn't made for small screens yet |
| Name | PingPong - API Testing Tool |
| Subtitle | Send requests to any server |
| Bundle ID | `app.playpingpong.PingPong`, or another one that is yours. It can't change later |
| SKU | `pingpong-safari` |
| Category | Developer Tools |
| Age rating | Everything "None", which gives the lowest age |
| Price | Free |
| App Privacy | Data Not Collected. Apple means data that you or your partners can read, and requests go only to the servers people enter |
| Encryption | Only what the system has, such as HTTPS, so it is exempt |
| Screenshots | `1`, `2`, `4` and `5`, for Mac |

**Keywords**

```text
api,http,rest,graphql,client,request,oauth,cors,json,developer,testing,collection
```

**Add this to the end of the description**

```text
After installing
1. Open the Settings of Safari, choose Extensions and turn on PingPong.
2. Go to www.playpingpong.app/table, choose PingPong in the toolbar and allow it on this website.
Safari asks for each server before PingPong may send requests to it.
```

**Notes for the review**

```text
No account is needed. The app contains a Safari web extension, and the app itself only explains how to turn it on.
1. Turn on PingPong in the Settings of Safari, under Extensions.
2. Open www.playpingpong.app/table, choose PingPong in the toolbar and allow it on this website. Reload the page.
3. Enter https://example.com and press Send. That server doesn't allow web pages, so PingPong offers "Allow and send again".
4. Click it and allow access to example.com. The request is sent again, now through the extension, and the answer appears.
The code of the extension is not minified and has no build step.
```

## After a store has accepted it

See "After the first upload to a store" in [bridge](../bridge/README.md).
