import assert from "node:assert/strict";
import { magnetFromSearch, PENDING_MAGNET_KEY, urlWithoutMagnet } from "./magnet-handler";
import {
  INTEGRATIONS_PROMPT_KEY,
  WATCH_FOLDER_ENABLED_KEY,
  WATCH_FOLDER_SEEN_KEY,
  shouldOfferIntegrations,
} from "./prefs";
import { isMobileDevice, supportsAppInstall, supportsWatchFolder, type BrowserEnv } from "./support";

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
  launchQueue: {},
  navigator: { userAgent: DESKTOP_CHROME, maxTouchPoints: 0 },
};

// Installing as an app: a launch queue, a secure context, and not a phone or tablet.
assert.equal(supportsAppInstall(desktop), true);
assert.equal(supportsAppInstall({ ...desktop, isSecureContext: false }), false);
assert.equal(supportsAppInstall({ ...desktop, launchQueue: undefined }), false);
assert.equal(
  supportsAppInstall({ ...desktop, navigator: { ...desktop.navigator, userAgent: ANDROID_CHROME } }),
  false
);
assert.equal(supportsAppInstall(undefined), false);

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
assert.equal(shouldOfferIntegrations({ shownBefore: false, appInstallSupported: true, watchFolderSupported: false }), true);
assert.equal(shouldOfferIntegrations({ shownBefore: false, appInstallSupported: false, watchFolderSupported: true }), true);
assert.equal(shouldOfferIntegrations({ shownBefore: true, appInstallSupported: true, watchFolderSupported: true }), false);
assert.equal(shouldOfferIntegrations({ shownBefore: false, appInstallSupported: false, watchFolderSupported: false }), false);

// New keys use the torro prefix.
for (const key of [
  PENDING_MAGNET_KEY,
  INTEGRATIONS_PROMPT_KEY,
  WATCH_FOLDER_ENABLED_KEY,
  WATCH_FOLDER_SEEN_KEY,
]) {
  assert.match(key, /^torro:/);
}

console.log("browser integrations support tests passed");
