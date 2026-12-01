/**
 * The watched folder's directory handle, kept in IndexedDB: localStorage can
 * only hold strings, and a handle can only be stored by structured clone.
 * Every function resolves (to null / false) rather than throwing, so a browser
 * with IndexedDB blocked simply forgets the folder on reload.
 */

import type { DirectoryHandleLike } from "./scan";

/** The part of `FileSystemDirectoryHandle` torro uses, including the permission calls lib.dom lacks. */
export type WatchDirectoryHandle = DirectoryHandleLike<File> & {
  kind: "directory";
  queryPermission?(descriptor: { mode: "read" }): Promise<PermissionState>;
  requestPermission?(descriptor: { mode: "read" }): Promise<PermissionState>;
  isSameEntry?(other: unknown): Promise<boolean>;
};

const DB_NAME = "torro";
const DB_VERSION = 1;
const STORE = "handles";
const WATCH_FOLDER_KEY = "watch-folder";

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME, DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
    request.onblocked = () => resolve(null);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest,
  fallback: T
): Promise<T> {
  const db = await openDb();
  if (!db) return fallback;
  return new Promise<T>((resolve) => {
    try {
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => {
        db.close();
        resolve((mode === "readonly" ? request.result : true) as T);
      };
      tx.onerror = () => {
        db.close();
        resolve(fallback);
      };
      tx.onabort = () => {
        db.close();
        resolve(fallback);
      };
    } catch {
      db.close();
      resolve(fallback);
    }
  });
}

export async function loadWatchFolderHandle(): Promise<WatchDirectoryHandle | null> {
  const value = await withStore<unknown>("readonly", (store) => store.get(WATCH_FOLDER_KEY), null);
  if (!value || typeof value !== "object") return null;
  const handle = value as Partial<WatchDirectoryHandle>;
  return handle.kind === "directory" && typeof handle.values === "function"
    ? (handle as WatchDirectoryHandle)
    : null;
}

/** False when the handle could not be stored (it is then watched until the tab closes). */
export function saveWatchFolderHandle(handle: WatchDirectoryHandle): Promise<boolean> {
  return withStore<boolean>("readwrite", (store) => store.put(handle, WATCH_FOLDER_KEY), false);
}

export function clearWatchFolderHandle(): Promise<boolean> {
  return withStore<boolean>("readwrite", (store) => store.delete(WATCH_FOLDER_KEY), false);
}
