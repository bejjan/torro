/**
 * Scanning a watched folder for new `.torrent` files. Plain functions over the
 * small part of the File System Access API they use, so tests (and the browser
 * check) can feed them a fake directory.
 */

/** The parts of a `File` a scan reads. */
export type FileLike = { name: string; size: number; lastModified: number };

export type FileHandleLike<F extends FileLike = FileLike> = {
  kind: "file";
  name: string;
  getFile(): Promise<F>;
};

export type DirectoryEntryLike<F extends FileLike = FileLike> =
  | FileHandleLike<F>
  | { kind: "directory"; name: string };

export type DirectoryHandleLike<F extends FileLike = FileLike> = {
  kind?: "directory";
  name: string;
  values(): AsyncIterable<DirectoryEntryLike<F>>;
};

export type WatchedFile<F extends FileLike = FileLike> = {
  /** Name, size and modified time: a file replaced under the same name counts as new. */
  key: string;
  name: string;
  size: number;
  lastModified: number;
  handle: FileHandleLike<F>;
};

/** Which files have been seen. `initialized` is false until the first scan of a folder. */
export type SeenIndex = { initialized: boolean; keys: string[] };

export const EMPTY_SEEN_INDEX: SeenIndex = { initialized: false, keys: [] };

/** Polling interval while the tab is visible and no folder observer is available. */
export const WATCH_POLL_MS = 4000;
/** With a folder observer, a slower poll in case it misses something. */
export const WATCH_OBSERVED_POLL_MS = 30000;

export function isTorrentFileName(name: string): boolean {
  return name.toLowerCase().endsWith(".torrent") && !name.startsWith(".");
}

export function watchedFileKey(file: FileLike): string {
  return JSON.stringify([file.name, file.size, file.lastModified]);
}

/**
 * The `.torrent` files at the top level of `dir`, newest first. Subfolders are
 * not entered. A file that vanishes between listing and reading is skipped.
 */
export async function scanTorrentFiles<F extends FileLike>(
  dir: DirectoryHandleLike<F>
): Promise<WatchedFile<F>[]> {
  const found: WatchedFile<F>[] = [];
  for await (const entry of dir.values()) {
    if (entry.kind !== "file" || !isTorrentFileName(entry.name)) continue;
    let file: F;
    try {
      file = await entry.getFile();
    } catch {
      continue;
    }
    found.push({
      key: watchedFileKey(file),
      name: entry.name,
      size: file.size,
      lastModified: file.lastModified,
      handle: entry,
    });
  }
  return found.sort((a, b) => b.lastModified - a.lastModified || a.name.localeCompare(b.name));
}

/**
 * Fold a scan into the seen index. The first scan of a folder marks everything
 * in it as seen, so only files that arrive later count as new. Keys of files no
 * longer in the folder are dropped, which keeps the index as small as the folder.
 */
export function reconcileScan<F extends FileLike>(
  index: SeenIndex,
  files: readonly WatchedFile<F>[]
): { index: SeenIndex; fresh: WatchedFile<F>[] } {
  const present = files.map((file) => file.key);
  if (!index.initialized) {
    return { index: { initialized: true, keys: present }, fresh: [] };
  }
  const seen = new Set(index.keys);
  const keys = present.filter((key) => seen.has(key));
  const fresh = files.filter((file) => !seen.has(file.key));
  return { index: { initialized: true, keys }, fresh };
}

export function markSeen(index: SeenIndex, keys: readonly string[]): SeenIndex {
  if (!keys.length) return index;
  const next = new Set(index.keys);
  for (const key of keys) next.add(key);
  return { initialized: index.initialized, keys: [...next] };
}

export function parseSeenIndex(raw: string | null): SeenIndex {
  if (!raw) return EMPTY_SEEN_INDEX;
  try {
    const parsed = JSON.parse(raw) as Partial<SeenIndex>;
    const keys = Array.isArray(parsed.keys) ? parsed.keys.filter((key) => typeof key === "string") : [];
    return { initialized: parsed.initialized === true, keys };
  } catch {
    return EMPTY_SEEN_INDEX;
  }
}

export function serializeSeenIndex(index: SeenIndex): string {
  return JSON.stringify(index);
}

/**
 * One watched folder: scans it, keeps the seen index, and reports its files:
 * the new ones, and all of them (new and already seen), newest first.
 * Scans never overlap; a scan asked for while one runs happens right after it.
 */
export class WatchFolderScanner<F extends FileLike = FileLike> {
  private index: SeenIndex;
  private fresh: WatchedFile<F>[] = [];
  private files: WatchedFile<F>[] = [];
  private running: Promise<boolean> | null = null;
  private again = false;
  private disposed = false;

  constructor(
    private readonly dir: DirectoryHandleLike<F>,
    private readonly store: { load(): SeenIndex; save(index: SeenIndex): void },
    private readonly onChange: (fresh: WatchedFile<F>[], all: WatchedFile<F>[]) => void,
    private readonly onError: (error: unknown) => void = () => {}
  ) {
    this.index = store.load();
  }

  get newFiles(): readonly WatchedFile<F>[] {
    return this.fresh;
  }

  /** Every .torrent file in the folder, new and seen. */
  get allFiles(): readonly WatchedFile<F>[] {
    return this.files;
  }

  /** Resolves true when the folder was read, false when it failed (reported through `onError`). */
  scan(): Promise<boolean> {
    if (this.disposed) return Promise.resolve(false);
    if (this.running) {
      this.again = true;
      return this.running;
    }
    this.running = this.run().finally(() => {
      this.running = null;
      if (this.again && !this.disposed) {
        this.again = false;
        void this.scan();
      }
    });
    return this.running;
  }

  private async run(): Promise<boolean> {
    let files: WatchedFile<F>[];
    try {
      files = await scanTorrentFiles(this.dir);
    } catch (error) {
      if (!this.disposed) this.onError(error);
      return false;
    }
    if (this.disposed) return false;
    // Seen keys may have been added while the scan ran (dismissed, added).
    const { index, fresh } = reconcileScan(this.index, files);
    this.commit(index, fresh, files);
    return true;
  }

  /** Mark files as seen: they leave the new list and stay out of it. */
  dismiss(keys: readonly string[]) {
    if (this.disposed || !keys.length) return;
    const drop = new Set(keys);
    this.commit(
      markSeen(this.index, keys),
      this.fresh.filter((file) => !drop.has(file.key)),
      this.files
    );
  }

  markAllSeen() {
    this.dismiss(this.fresh.map((file) => file.key));
  }

  dispose() {
    this.disposed = true;
  }

  private commit(index: SeenIndex, fresh: WatchedFile<F>[], files: WatchedFile<F>[]) {
    const changedIndex =
      index.initialized !== this.index.initialized || !sameKeys(index.keys, this.index.keys);
    this.index = index;
    if (changedIndex) this.store.save(index);
    const keysOf = (list: readonly WatchedFile<F>[]) => list.map((file) => file.key);
    const changedFresh = !sameKeys(keysOf(fresh), keysOf(this.fresh));
    const changedFiles = !sameKeys(keysOf(files), keysOf(this.files));
    this.fresh = fresh;
    this.files = files;
    if (changedFresh || changedFiles) this.onChange(fresh, files);
  }
}

function sameKeys(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && a.every((key, index) => key === b[index]);
}

/** "just now", "5 min ago", "3 h ago", or a date: when a file arrived, in the foldout. */
export function formatFileAge(lastModified: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - lastModified) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(lastModified).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** How many already-seen files the foldout lists, newest first. */
export const SEEN_FILES_SHOWN = 10;

/**
 * The folder's files that are not new, newest first, cut to the newest `max`;
 * `hidden` counts the older ones left out.
 */
export function seenFilesToShow<F extends FileLike>(
  all: readonly WatchedFile<F>[],
  fresh: readonly WatchedFile<F>[],
  max = SEEN_FILES_SHOWN
): { shown: WatchedFile<F>[]; hidden: number } {
  const freshKeys = new Set(fresh.map((file) => file.key));
  const seen = all.filter((file) => !freshKeys.has(file.key));
  return { shown: seen.slice(0, max), hidden: Math.max(0, seen.length - max) };
}
