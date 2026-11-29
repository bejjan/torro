import assert from "node:assert/strict";
import {
  LEGACY_STORAGE_PREFIXES,
  legacyStorageKeys,
  readLocalStorage,
  readSessionStorage,
  removeLocalStorage,
  removeSessionStorage,
  storageKey,
  writeLocalStorage,
} from "./storage";
import { parseClientKind } from "./backend/client-kind";
import { NOTIFY_ON_COMPLETE_STORAGE_KEY, NOTIFY_TORRENT_IDS_STORAGE_KEY } from "./notify-complete";

assert.equal(storageKey("sidebar-width"), "torro:sidebar-width");
assert.equal(storageKey("admin-demo"), "torro:admin-demo");
assert.equal(storageKey("notify-on-complete"), "torro:notify-on-complete");
assert.equal(storageKey("notify-torrent-ids"), "torro:notify-torrent-ids");
assert.equal(NOTIFY_ON_COMPLETE_STORAGE_KEY, "torro:notify-on-complete");
assert.equal(NOTIFY_TORRENT_IDS_STORAGE_KEY, "torro:notify-torrent-ids");
assert.deepEqual([...LEGACY_STORAGE_PREFIXES], ["nova", "deluge-nova"]);
assert.deepEqual(legacyStorageKeys("sidebar-width"), ["nova:sidebar-width", "deluge-nova:sidebar-width"]);
assert.equal(parseClientKind("transmission"), "transmission");
assert.equal(parseClientKind("qbittorrent"), "qbittorrent");
assert.equal(parseClientKind("deluge"), "deluge");
assert.equal(parseClientKind(null), "deluge");
assert.equal(parseClientKind("nope"), "deluge");

// Settings saved under an old prefix survive the rename: read once, copied to the new key.
{
  class MemoryStorage {
    map = new Map<string, string>();
    getItem(key: string) {
      return this.map.has(key) ? (this.map.get(key) as string) : null;
    }
    setItem(key: string, value: string) {
      this.map.set(key, value);
    }
    removeItem(key: string) {
      this.map.delete(key);
    }
  }
  const g = globalThis as Record<string, unknown>;
  const saved = { window: g.window, localStorage: g.localStorage, sessionStorage: g.sessionStorage };
  const local = new MemoryStorage();
  const session = new MemoryStorage();
  g.window = {};
  g.localStorage = local;
  g.sessionStorage = session;
  try {
    // From `nova:` (the name until the rename).
    local.setItem("nova:sidebar-width", "300");
    assert.equal(readLocalStorage(storageKey("sidebar-width")), "300");
    assert.equal(local.getItem("torro:sidebar-width"), "300", "copied forward");

    // From `deluge-nova:` (the name before that).
    local.setItem("deluge-nova:details-dock", "right");
    assert.equal(readLocalStorage(storageKey("details-dock")), "right");
    assert.equal(local.getItem("torro:details-dock"), "right");

    // The newest name wins over older ones.
    local.setItem("nova:theme-test", "old");
    local.setItem("deluge-nova:theme-test", "older");
    assert.equal(readLocalStorage(storageKey("theme-test")), "old");
    writeLocalStorage(storageKey("theme-test"), "new");
    assert.equal(readLocalStorage(storageKey("theme-test")), "new");

    // Removing clears every name, so an old value cannot come back.
    removeLocalStorage(storageKey("theme-test"));
    assert.equal(readLocalStorage(storageKey("theme-test")), null);
    assert.equal(local.getItem("nova:theme-test"), null);
    assert.equal(local.getItem("deluge-nova:theme-test"), null);

    // Keys without a torro prefix are read as they are.
    local.setItem("theme", "dark");
    assert.equal(readLocalStorage("theme"), "dark");

    // Session storage (Transmission / qBittorrent passwords for this tab) works the same way.
    session.setItem("nova:transmission-password", "secret");
    assert.equal(readSessionStorage(storageKey("transmission-password")), "secret");
    assert.equal(session.getItem("torro:transmission-password"), "secret");
    removeSessionStorage(storageKey("transmission-password"));
    assert.equal(readSessionStorage(storageKey("transmission-password")), null);
    assert.equal(session.getItem("nova:transmission-password"), null);
  } finally {
    g.window = saved.window;
    g.localStorage = saved.localStorage;
    g.sessionStorage = saved.sessionStorage;
  }
}

console.log("storage / client-kind tests passed");
