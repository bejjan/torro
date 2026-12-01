import { isMagnetUri } from "@/lib/deluge/files-tree";
import { readSessionStorage, removeSessionStorage, storageKey, writeSessionStorage } from "@/lib/storage";

/**
 * The query parameter torro is opened with for a magnet link: `/?magnet=<link>`.
 * The installed app registers it (`protocol_handlers` in `app/manifest.ts`).
 */
export const MAGNET_QUERY_PARAM = "magnet";

/** A magnet link torro was opened with, kept across sign-in (session storage, this tab only). */
export const PENDING_MAGNET_KEY = storageKey("pending-magnet");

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
