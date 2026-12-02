/**
 * Which optional browser integrations this browser can do. Both are feature
 * detected; nothing is assumed from the browser's name. Where a check fails,
 * the feature is not shown at all.
 */

/** The parts of `window` the checks read, so tests can pass a plain object. */
export type BrowserEnv = {
  isSecureContext?: boolean;
  showDirectoryPicker?: unknown;
  launchQueue?: unknown;
  navigator?: {
    userAgent?: string;
    maxTouchPoints?: number;
    userAgentData?: { mobile?: boolean };
  };
};

/** Phones and tablets: a watched folder makes no sense there, even where the picker exists. */
export function isMobileDevice(env: BrowserEnv): boolean {
  const nav = env.navigator;
  if (!nav) return false;
  if (typeof nav.userAgentData?.mobile === "boolean" && nav.userAgentData.mobile) return true;
  const ua = nav.userAgent ?? "";
  if (/Android|iPhone|iPad|iPod|Mobi|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(ua)) return true;
  // iPadOS reports itself as a Mac; a touch screen gives it away.
  if (/Macintosh/.test(ua) && (nav.maxTouchPoints ?? 0) > 1) return true;
  return false;
}

/**
 * torro can be installed as an app that opens .torrent files and magnet links:
 * the browser has a launch queue (Chromium on desktop), the page is a secure
 * context, and this is not a phone or tablet.
 */
export function supportsAppInstall(env: BrowserEnv | undefined): boolean {
  if (!env?.isSecureContext) return false;
  if (env.launchQueue == null) return false;
  return !isMobileDevice(env);
}

/** `showDirectoryPicker` exists, the page is a secure context, and this is not a phone or tablet. */
export function supportsWatchFolder(env: BrowserEnv | undefined): boolean {
  if (!env?.isSecureContext) return false;
  if (typeof env.showDirectoryPicker !== "function") return false;
  return !isMobileDevice(env);
}

/** The live window, or undefined on the server. */
export function browserEnv(): BrowserEnv | undefined {
  return typeof window === "undefined" ? undefined : (window as unknown as BrowserEnv);
}
