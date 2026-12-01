import assert from "node:assert/strict";
import {
  magnetFromSearch,
  magnetHandlerUrl,
  MAGNET_HANDLER_ASKED_KEY,
  PENDING_MAGNET_KEY,
  urlWithoutMagnet,
} from "./magnet-handler";
import {
  INTEGRATIONS_PROMPT_KEY,
  WATCH_FOLDER_ENABLED_KEY,
  WATCH_FOLDER_SEEN_KEY,
  shouldOfferIntegrations,
} from "./prefs";
import { isMobileDevice, supportsMagnetHandler, supportsWatchFolder, type BrowserEnv } from "./support";

const fn = () => {};
const DESKTOP_CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const ANDROID_CHROME =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const IPAD_SAFARI =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

const desktop: BrowserEnv = {
  isSecureContext: true,
  showDirectoryPicker: fn,
  navigator: { registerProtocolHandler: fn, userAgent: DESKTOP_CHROME, maxTouchPoints: 0 },
};

// Magnet links: the API and a secure context, nothing else.
assert.equal(supportsMagnetHandler(desktop), true);
assert.equal(supportsMagnetHandler({ ...desktop, isSecureContext: false }), false);
assert.equal(supportsMagnetHandler({ ...desktop, navigator: { userAgent: DESKTOP_CHROME } }), false);
assert.equal(supportsMagnetHandler(undefined), false);

// Watched folder: the picker, a secure context, and not a phone or tablet.
assert.equal(supportsWatchFolder(desktop), true);
assert.equal(supportsWatchFolder({ ...desktop, isSecureContext: false }), false);
assert.equal(supportsWatchFolder({ ...desktop, showDirectoryPicker: undefined }), false);
assert.equal(
  supportsWatchFolder({ ...desktop, navigator: { ...desktop.navigator, userAgent: ANDROID_CHROME } }),
  false
);
assert.equal(
  supportsWatchFolder({ ...desktop, navigator: { ...desktop.navigator, userAgentData: { mobile: true } } }),
  false
);
assert.equal(supportsWatchFolder(undefined), false);

// iPadOS calls itself a Mac; its touch screen gives it away.
assert.equal(isMobileDevice({ navigator: { userAgent: IPAD_SAFARI, maxTouchPoints: 5 } }), true);
assert.equal(isMobileDevice({ navigator: { userAgent: IPAD_SAFARI, maxTouchPoints: 0 } }), false);
assert.equal(isMobileDevice({}), false);

// The handler URL is this page with ?magnet=%s.
assert.equal(
  magnetHandlerUrl({ origin: "https://nas.example:8088", pathname: "/" }),
  "https://nas.example:8088/?magnet=%s"
);

// Reading the link: decoded, and only magnet: links.
const link = "magnet:?xt=urn:btih:0123456789abcdef0123456789abcdef01234567&dn=Ubuntu";
assert.equal(magnetFromSearch(`?magnet=${encodeURIComponent(link)}`), link);
assert.equal(magnetFromSearch("?magnet=https%3A%2F%2Fevil.example%2Fx.torrent"), null);
assert.equal(magnetFromSearch("?magnet="), null);
assert.equal(magnetFromSearch("?other=1"), null);

// Clearing it from the address bar keeps the rest of the URL.
assert.equal(urlWithoutMagnet(`https://h/?magnet=${encodeURIComponent(link)}`), "/");
assert.equal(urlWithoutMagnet(`https://h/app?x=1&magnet=abc#top`), "/app?x=1#top");

// The one-time dialog: only when unseen and something is supported.
assert.equal(shouldOfferIntegrations({ shownBefore: false, magnetSupported: true, watchFolderSupported: false }), true);
assert.equal(shouldOfferIntegrations({ shownBefore: false, magnetSupported: false, watchFolderSupported: true }), true);
assert.equal(shouldOfferIntegrations({ shownBefore: true, magnetSupported: true, watchFolderSupported: true }), false);
assert.equal(shouldOfferIntegrations({ shownBefore: false, magnetSupported: false, watchFolderSupported: false }), false);

// New keys use the torro prefix.
for (const key of [
  MAGNET_HANDLER_ASKED_KEY,
  PENDING_MAGNET_KEY,
  INTEGRATIONS_PROMPT_KEY,
  WATCH_FOLDER_ENABLED_KEY,
  WATCH_FOLDER_SEEN_KEY,
]) {
  assert.match(key, /^torro:/);
}

console.log("browser integrations support tests passed");
