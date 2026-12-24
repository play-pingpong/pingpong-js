// Bundlers for browsers use this file instead of node.ts (see "browser" in package.json), so undici is left out.
export { BrowserHttpClient as NodeHttpClient } from './browser.js';
