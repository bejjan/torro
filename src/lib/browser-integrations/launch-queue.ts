/**
 * torro installed as an app: .torrent files opened with it, magnet links it
 * handles, and the browser's install prompt. Launches can arrive before the
 * user has signed in, so they wait here until the shell takes them.
 */

import { torrentFilesFromList } from "@/lib/deluge/add-torrent-queue";
import { magnetFromSearch } from "./magnet-handler";

type LaunchFileHandle = { kind?: string; getFile(): Promise<File> };
export type LaunchParams = { files?: readonly LaunchFileHandle[]; targetURL?: string };
type LaunchQueue = { setConsumer(consumer: (params: LaunchParams) => void): void };

/** The `beforeinstallprompt` event: Chromium's install offer, kept to show on a click. */
export type InstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type Launched = { files: File[]; magnets: string[] };

let pending: Launched = { files: [], magnets: [] };
let installPrompt: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
/** The address the page loaded with: a link in it is already handled by `stashMagnetFromLocation`. */
const initialHref = typeof window === "undefined" ? "" : window.location.href;

function notify() {
  for (const listener of listeners) listener();
}

/**
 * The magnet link a launch carries, unless it is the one the page was loaded
 * with (a first launch navigates to `/?magnet=…`, and that is read from the
 * address bar instead).
 */
export function magnetFromLaunch(targetURL: string | undefined, loadedHref: string): string | null {
  if (!targetURL || targetURL === loadedHref) return null;
  try {
    return magnetFromSearch(new URL(targetURL).search);
  } catch {
    return null;
  }
}

/** Read a launch: its .torrent files and magnet link, ignoring anything else. */
export async function readLaunch(params: LaunchParams, loadedHref: string): Promise<Launched> {
  const files: File[] = [];
  for (const handle of params.files ?? []) {
    if (handle.kind && handle.kind !== "file") continue;
    try {
      files.push(await handle.getFile());
    } catch {
      /* gone, or not readable */
    }
  }
  const magnet = magnetFromLaunch(params.targetURL, loadedHref);
  return { files: torrentFilesFromList(files), magnets: magnet ? [magnet] : [] };
}

let started = false;

/** Listen for launches and the install prompt. Call once, as early as possible. */
export function startLaunchQueue(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  const queue = (window as unknown as { launchQueue?: LaunchQueue }).launchQueue;
  queue?.setConsumer((params) => {
    void readLaunch(params, initialHref).then((launch) => {
      if (!launch.files.length && !launch.magnets.length) return;
      pending = {
        files: [...pending.files, ...launch.files],
        magnets: [...pending.magnets, ...launch.magnets],
      };
      notify();
    });
  });
  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep the browser's own offer for the Install button in Settings.
    event.preventDefault();
    installPrompt = event as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    installed = true;
    notify();
  });
}

/** Launches waiting for the shell, removed as they are read. */
export function takeLaunched(): Launched {
  const taken = pending;
  pending = { files: [], magnets: [] };
  return taken;
}

export function hasLaunched(): boolean {
  return pending.files.length > 0 || pending.magnets.length > 0;
}

export function subscribeLaunchQueue(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether this browser can open files with an installed web app (Chromium on desktop). */
export function supportsFileHandling(): boolean {
  return typeof window !== "undefined" && "launchQueue" in window && window.isSecureContext;
}

/** torro is running as the installed app (its own window), not in a browser tab. */
export function runningAsApp(): boolean {
  if (typeof window === "undefined") return false;
  return ["standalone", "window-controls-overlay", "minimal-ui"].some(
    (mode) => window.matchMedia(`(display-mode: ${mode})`).matches
  );
}

export function installPromptAvailable(): boolean {
  return installPrompt != null;
}

export function wasJustInstalled(): boolean {
  return installed;
}

/** Show the browser's install dialog. Call from a click. Resolves true when installed. */
export async function promptInstall(): Promise<boolean> {
  const event = installPrompt;
  if (!event) return false;
  installPrompt = null;
  notify();
  await event.prompt();
  const { outcome } = await event.userChoice;
  return outcome === "accepted";
}
