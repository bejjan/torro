import { readLocalStorage, storageKey, writeLocalStorage } from "@/lib/storage";

/** Set when the one-time "browser integrations" dialog has been shown and closed. */
export const INTEGRATIONS_PROMPT_KEY = storageKey("integrations-prompt");

/** "0" when folder watching is turned off; the chosen folder is kept for turning it back on. */
export const WATCH_FOLDER_ENABLED_KEY = storageKey("watch-folder:enabled");

/** Files already seen in the watched folder (see `watch-folder/scan.ts`). */
export const WATCH_FOLDER_SEEN_KEY = storageKey("watch-folder:seen");

export function wasIntegrationsPromptShown(): boolean {
  return readLocalStorage(INTEGRATIONS_PROMPT_KEY) != null;
}

export function markIntegrationsPromptShown(): void {
  writeLocalStorage(INTEGRATIONS_PROMPT_KEY, "1");
}

/**
 * Whether the one-time dialog should open: not shown before, and at least one
 * of the integrations works in this browser (otherwise it has nothing to offer).
 */
export function shouldOfferIntegrations(input: {
  shownBefore: boolean;
  appInstallSupported: boolean;
  watchFolderSupported: boolean;
}): boolean {
  if (input.shownBefore) return false;
  return input.appInstallSupported || input.watchFolderSupported;
}

export function readWatchFolderEnabled(): boolean {
  return readLocalStorage(WATCH_FOLDER_ENABLED_KEY) !== "0";
}

export function writeWatchFolderEnabled(enabled: boolean): void {
  writeLocalStorage(WATCH_FOLDER_ENABLED_KEY, enabled ? "1" : "0");
}
