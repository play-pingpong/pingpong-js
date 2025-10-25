# Support & Troubleshooting

Need help with 0xPingPong? This page contains common issues, solutions, and ways to get support.

## 🆘 Getting Help

### Reporting Issues
- **GitHub Issues**: [0xPingPong Issues](https://github.com/0xdps/pingpong-extension/issues)
- **Email**: support@0xdps.dev (if available)
- **Discussions**: [GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)

When reporting an issue, please include:
- Browser name and version
- Extension version
- Steps to reproduce the problem
- Expected vs actual behavior
- Any error messages from the browser console
- Screenshots if relevant

## 🔧 Common Issues and Solutions

### Installation Issues

#### ❌ "Extension fails to load" or "Invalid manifest"
**Chrome:**
- Ensure you're loading from the `builds/chrome` folder, not `builds/firefox`
- Check that Developer mode is enabled in `chrome://extensions/`
- Try refreshing the extension or reloading it

**Firefox:**
- Ensure you're selecting the `manifest.json` from `builds/firefox`
- Check that you're loading a temporary add-on, not a permanent one
- Verify Firefox version is 91 or higher

#### ❌ "Extension icon not appearing in toolbar"
**Solution:**
- Try disabling and re-enabling the extension
- Close and reopen the browser
- Check that the extension loaded without errors in the management page

### Usage Issues

#### ❌ "Nothing happens when I click the extension icon"
**Solution:**
1. Check the browser console for errors:
   - **Chrome**: Right-click extension icon → Inspect → check Console tab
   - **Firefox**: Click the extension → Inspect → check Console tab
2. Try reloading the extension
3. Verify the extension loaded successfully in the management page

#### ❌ "Requests are not sending"
**Troubleshooting:**
- Verify the URL is complete (include `http://` or `https://`)
- Check that the HTTP method is selected
- Ensure no required headers are missing
- Look at the Response section for error details
- Check browser console for network errors
- Verify the target URL is accessible (try in a regular browser tab)

#### ❌ "Getting 'Failed to parse URL' error"
**Solution:**
- Ensure the URL starts with `http://` or `https://`
- Check for invalid characters in the URL
- Remove any spaces or special characters
- If the URL contains query parameters, they will be automatically moved to the URL bar

#### ❌ "Response not showing"
**Troubleshooting:**
- Check that the request was actually sent (look for status code)
- Verify the target server is responding
- Check browser console for CORS or security errors
- Try a simple request to test (e.g., `https://httpbin.org/get`)
- Ensure the Response panel is visible (scroll if needed)

### cURL Import Issues

#### ❌ "cURL import showing 'invalid curl format'"
**Possible causes:**
- cURL command is incomplete or malformed
- Missing the `curl` keyword at the start
- Unclosed quotes in the command
- Invalid escape sequences

**Solution:**
- Copy the entire cURL command including `curl` at the beginning
- Verify the command runs correctly in a terminal first
- Check for properly closed quotes and brackets
- Multi-line commands with backslashes should work - try pasting the full command

#### ❌ "URL not parsing correctly from cURL"
**Solution:**
- Ensure the URL is quoted in the cURL command
- Check that the URL contains `http://` or `https://`
- Try copying the cURL from the browser's Network tab (usually most reliable)

#### ❌ "Headers not importing from cURL"
**Solution:**
- Verify headers are specified with `-H` or `--header` flags
- Check that header format is `"Key: Value"`
- Ensure quotes are properly closed

### History Issues

#### ❌ "History not appearing"
**Troubleshooting:**
- Send a request first - history only saves after a successful request
- Check that storage is enabled in your browser
- Try switching tabs and returning to the extension
- Close and reopen the extension to force a refresh

#### ❌ "History not persisting between sessions"
**Solution:**
- Check that browser storage is not being cleared on exit
- Verify the extension has permission to use storage
- Try clearing browser cache and restarting the browser
- Reinstall the extension if storage seems corrupted

#### ❌ "History items not syncing across tabs"
**Solution:**
- History syncs automatically but may have a slight delay
- Try clicking on different tabs and returning
- Close all extension tabs and reopen one
- Check browser console for storage errors

### Settings Issues

#### ❌ "Settings not persisting"
**Solution:**
- Verify the extension has storage permission
- Check browser's storage settings aren't blocking extensions
- Try clearing browser cache and restarting
- Ensure you're using the same browser profile

### Content Type & Body Issues

#### ❌ "Body content type changes not updating Content-Type header"
**Solution:**
- The header should update automatically when you select a content type
- If not, try reloading the extension
- Manually add/edit the `Content-Type` header if needed

#### ❌ "Tab key not working in body editor"
**Solution:**
- This should insert a tab character, not jump to next element
- If not working, try reloading the extension
- Use `Shift+Tab` to dedent

#### ❌ "JSON/XML syntax highlighting not showing"
**Solution:**
- Select the correct content type or raw format
- The editor should automatically highlight based on selection
- Try typing a few characters to trigger syntax highlighting

### Parameters & Headers Issues

#### ❌ "Can't edit URL parameters directly"
**Solution:**
- You can add parameters directly in the URL (e.g., `?key=value`)
- Changes in the URL will sync to the Parameters section
- Use the Parameters section for easier visual management

#### ❌ "New parameters/headers appearing unchecked"
**Solution:**
- This is by design - new fields default to unchecked (disabled)
- Check the checkbox to enable the field in your request
- This prevents unexpected layout shifts and accidental field inclusion

#### ❌ "Parameters not appearing in the URL"
**Solution:**
- Parameters are synced bidirectionally between URL and form
- Changes should appear immediately
- Try typing slowly if experiencing lag
- Reload the extension if sync seems broken

### Dark Theme Issues

#### ❌ "Some elements still showing in light colors"
**Solution:**
- The extension is dark-theme only
- All elements should be dark by default
- Try reloading the extension
- Check browser zoom level (100% recommended)
- Clear browser cache and restarting might help

## 🐛 Browser-Specific Issues

### Chrome-Specific

#### ❌ Service worker errors in Chrome DevTools
**Solution:**
- Check the service worker console at `chrome://extensions/`
- Click on "Errors" link under the extension
- Look for specific error messages
- Reload the extension

#### ❌ "Load unpacked" button not appearing
**Solution:**
- Ensure Developer mode is enabled in top-right of `chrome://extensions/`
- If still missing, toggle Developer mode off and on again

### Firefox-Specific

#### ❌ Extension showing as temporary in Firefox
**Solution:**
- This is normal for temporary add-ons
- If you want permanent installation, package it as an .xpi file
- For development, temporary installation is fine

#### ❌ "about:debugging" shows no add-ons
**Solution:**
- Click "This Firefox" in the left sidebar
- Ensure you're in the correct Firefox instance
- Try reloading the page

## 📊 Enabling Debug Mode

To get more information for troubleshooting:

1. **Open the extension**
2. **Open browser Developer Tools** (`F12` or `Ctrl+Shift+I`)
3. **Go to Console tab**
4. **Look for any errors or warnings**
5. **Take note of error messages to include when reporting issues**

### Chrome DevTools
- Background script errors: Go to `chrome://extensions/` → Click "Errors"
- Extension console: Right-click extension icon → Inspect → Console tab

### Firefox DevTools
- Browser console: `Ctrl+Shift+K` (or `Cmd+Shift+K`)
- Extension console: `about:debugging` → Inspect extension

## 🔍 Checking Browser Console

**Chrome:**
```
1. Click extension icon → "Inspect popup" (or "Inspect")
2. Or press F12 while extension is open
3. Go to Console tab
4. Check for red error messages
```

**Firefox:**
```
1. Press Ctrl+Shift+K (or Cmd+Shift+K)
2. Check for red error messages
3. Copy error text for support request
```

## 📝 Creating a Support Request

When creating a support request, please provide:

```
Browser: Chrome / Firefox
Version: X.X.X
Extension Version: 1.0.0

Issue Description:
[Clear description of the problem]

Steps to Reproduce:
1. [First step]
2. [Second step]
3. [etc.]

Expected Behavior:
[What should happen]

Actual Behavior:
[What actually happens]

Browser Console Errors:
[Copy-paste any errors from developer console]

Screenshots:
[If applicable]
```

## 💬 FAQ

**Q: Is my data stored securely?**
A: All data is stored locally in your browser's storage. No data is sent to external servers. See [PRIVACY.md](PRIVACY.md) for details.

**Q: Can I export my request history?**
A: This feature may be added in future versions. Currently, history is stored locally.

**Q: Why do I need to allow extension permissions?**
A: The extension needs to make HTTP requests to any URL (that's why you see `http://*/*` and `https://*/*`). This is necessary for an API testing tool.

**Q: Does this work offline?**
A: Yes! The extension works offline for building requests. API requests require internet connectivity to reach the target server.

**Q: Can I use this on mobile?**
A: Chrome and Firefox mobile don't support extensions, so this only works on desktop browsers.

## 🔗 Useful Resources

- [GitHub Issues](https://github.com/0xdps/pingpong-extension/issues)
- [GitHub Discussions](https://github.com/0xdps/pingpong-extension/discussions)
- [Chrome Extension Troubleshooting](https://support.google.com/chrome_webstore/answer/2811969)
- [Firefox Extension Troubleshooting](https://support.mozilla.org/en-US/kb/troubleshoot-extensions-themes)

## 📞 Contact

- **Email**: support@0xdps.dev (if available)
- **GitHub**: [@0xdps](https://github.com/0xdps)

---

Still need help? Open an issue on [GitHub](https://github.com/0xdps/pingpong-extension/issues) or email support!
