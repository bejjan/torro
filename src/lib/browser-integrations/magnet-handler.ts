import { isMagnetUri } from "@/lib/deluge/files-tree";
import {
  readLocalStorage,
  readSessionStorage,
  removeSessionStorage,
  storageKey,
  writeLocalStorage,
  writeSessionStorage,
} from "@/lib/storage";
import { browserEnv, supportsMagnetHandler } from "./support";

/** The query parameter the registered handler opens torro with: `/?magnet=<link>`. */
export const MAGNET_QUERY_PARAM = "magnet";

/**
 * Set once the user has been asked to register torro for magnet links. Browsers
 * can't say whether a handler is registered, so this is all torro knows.
 */
export const MAGNET_HANDLER_ASKED_KEY = storageKey("magnet-handler-asked");

/** A magnet link torro was opened with, kept across sign-in (session storage, this tab only). */
export const PENDING_MAGNET_KEY = storageKey("pending-magnet");

/**
 * A harmless link to check the registration with: when torro is the handler,
 * it opens torro with this in the Add dialog (and nothing is added unless the
 * user clicks Add). The hash is all zeros, so no real torrent matches.
 */
export const MAGNET_TEST_LINK =
  "magnet:?xt=urn:btih:0000000000000000000000000000000000000000&dn=torro+test+link";

/**
 * The handler URL: this page with `?magnet=%s`. The browser fills in the link,
 * percent-encoded. Same origin as the page, as `registerProtocolHandler` requires.
 */
export function magnetHandlerUrl(location: { origin: string; pathname: string }): string {
  return `${location.origin}${location.pathname}?${MAGNET_QUERY_PARAM}=%s`;
}

/**
 * The magnet link in a query string, or null. Only `magnet:` links count, so a
 * crafted `?magnet=` can't smuggle anything else into the Add dialog.
 */
export function magnetFromSearch(search: string): string | null {
  const value = new URLSearchParams(search).get(MAGNET_QUERY_PARAM);
  if (!value) return null;
  const link = value.trim();
  return isMagnetUri(link) ? link : null;
}

/** `href` without the magnet parameter, for `history.replaceState`. */
export function urlWithoutMagnet(href: string): string {
  const url = new URL(href);
  url.searchParams.delete(MAGNET_QUERY_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Ask the browser to open magnet links here. Call only from a click: browsers
 * ignore the request otherwise. Returns false where the API is missing or throws.
 */
export function registerMagnetHandler(): boolean {
  if (!supportsMagnetHandler(browserEnv())) return false;
  writeLocalStorage(MAGNET_HANDLER_ASKED_KEY, "1");
  try {
    navigator.registerProtocolHandler("magnet", magnetHandlerUrl(window.location));
    return true;
  } catch {
    return false;
  }
}

export function wasMagnetHandlerAsked(): boolean {
  return readLocalStorage(MAGNET_HANDLER_ASKED_KEY) === "1";
}

/**
 * Move a `?magnet=` link from the address bar into session storage, so it
 * survives signing in and a reload does not add it again.
 */
export function stashMagnetFromLocation(): void {
  if (typeof window === "undefined") return;
  const link = magnetFromSearch(window.location.search);
  if (!new URLSearchParams(window.location.search).has(MAGNET_QUERY_PARAM)) return;
  if (link) writeSessionStorage(PENDING_MAGNET_KEY, link);
  window.history.replaceState(window.history.state, "", urlWithoutMagnet(window.location.href));
}

export function hasPendingMagnet(): boolean {
  return readSessionStorage(PENDING_MAGNET_KEY) != null;
}

/** The pending magnet link, removed as it is read. */
export function takePendingMagnet(): string | null {
  const link = readSessionStorage(PENDING_MAGNET_KEY);
  if (link == null) return null;
  removeSessionStorage(PENDING_MAGNET_KEY);
  return isMagnetUri(link) ? link : null;
}
