/** Prefix for every key torro keeps in browser storage. */
export const STORAGE_PREFIX = "torro";

/**
 * Prefixes earlier versions used, newest first: `nova:` (until the rename to
 * torro) and `deluge-nova:` before that. A value found under one of them is
 * copied to the current key the first time it is read, so settings survive.
 */
export const LEGACY_STORAGE_PREFIXES = ["nova", "deluge-nova"] as const;

export function storageKey(suffix: string): string {
  return `${STORAGE_PREFIX}:${suffix}`;
}

export function legacyStorageKeys(suffix: string): string[] {
  return LEGACY_STORAGE_PREFIXES.map((prefix) => `${prefix}:${suffix}`);
}

function suffixOf(key: string): string | null {
  for (const prefix of [STORAGE_PREFIX, ...LEGACY_STORAGE_PREFIXES]) {
    if (key.startsWith(`${prefix}:`)) return key.slice(prefix.length + 1);
  }
  return null;
}

/** Read `key`, falling back to its legacy names and copying a found value forward. */
function readWithLegacyFallback(store: Storage, key: string): string | null {
  const fresh = store.getItem(key);
  if (fresh != null) return fresh;
  const suffix = suffixOf(key);
  if (!suffix) return null;
  for (const legacyKey of legacyStorageKeys(suffix)) {
    const legacy = store.getItem(legacyKey);
    if (legacy == null) continue;
    try {
      store.setItem(storageKey(suffix), legacy);
    } catch {
      /* quota / private mode */
    }
    return legacy;
  }
  return null;
}

/** Remove `key` and its legacy names, so a cleared value does not come back from an old prefix. */
function removeWithLegacy(store: Storage, key: string) {
  store.removeItem(key);
  const suffix = suffixOf(key);
  if (suffix) for (const legacyKey of legacyStorageKeys(suffix)) store.removeItem(legacyKey);
}

export function readLocalStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return readWithLegacyFallback(localStorage, key);
  } catch {
    return null;
  }
}

export function writeLocalStorage(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, value);
  } catch {
    /* quota / private mode */
  }
}

export function removeLocalStorage(key: string) {
  if (typeof window === "undefined") return;
  try {
    removeWithLegacy(localStorage, key);
  } catch {
    /* quota / private mode */
  }
}

export function readSessionStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return readWithLegacyFallback(sessionStorage, key);
  } catch {
    return null;
  }
}

export function writeSessionStorage(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* quota / private mode */
  }
}

export function removeSessionStorage(key: string) {
  if (typeof window === "undefined") return;
  try {
    removeWithLegacy(sessionStorage, key);
  } catch {
    /* quota / private mode */
  }
}
