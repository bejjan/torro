import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ABOUT_APP_NAME,
  ABOUT_CLIENT_LINKS,
  ABOUT_LICENSE,
  ABOUT_NOT_CONNECTED,
  ABOUT_PROJECT_LABEL,
  ABOUT_RPC,
  ABOUT_TAGLINE,
  UI_VERSION,
  aboutVersionRows,
  loadAboutInfo,
  type AboutInfo,
} from "./about";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };

assert.equal(ABOUT_APP_NAME, "torro");
assert.equal(ABOUT_TAGLINE, "A modern web UI for Deluge, Transmission, and qBittorrent.");
assert.doesNotMatch(ABOUT_TAGLINE, /nova/i);
assert.equal(ABOUT_LICENSE, "GPL-3.0");
assert.equal(ABOUT_PROJECT_LABEL, "Deluge website");
// Deluge 2 has no core.get_version; its daemon version is daemon.get_version.
assert.equal(ABOUT_RPC.daemonVersion, "daemon.get_version");
assert.equal(ABOUT_RPC.libtorrentVersion, "core.get_libtorrent_version");
assert.equal(UI_VERSION, pkg.version);
assert.equal(ABOUT_NOT_CONNECTED, "Not connected");
assert.equal(ABOUT_CLIENT_LINKS.deluge.url, "https://www.deluge-torrent.org/");
assert.equal(ABOUT_CLIENT_LINKS.transmission.url, "https://transmissionbt.com/");
assert.equal(ABOUT_CLIENT_LINKS.qbittorrent.url, "https://www.qbittorrent.org/");

{
  const info = (daemonVersion: string | null, libtorrentVersion: string | null): AboutInfo => ({
    uiVersion: "1.2.3",
    connected: true,
    daemonVersion,
    libtorrentVersion,
  });
  const pairs = (rows: ReturnType<typeof aboutVersionRows>) => rows.map((r) => [r.label, r.value]);

  assert.deepEqual(pairs(aboutVersionRows("deluge", info("2.1.1", "2.0.9.0"))), [
    ["torro", "1.2.3"],
    ["Deluge", "2.1.1"],
    ["libtorrent", "2.0.9.0"],
  ]);
  assert.deepEqual(pairs(aboutVersionRows("qbittorrent", info("v5.0.2", "2.0.10.0"))), [
    ["torro", "1.2.3"],
    ["qBittorrent", "5.0.2"],
    ["libtorrent", "2.0.10.0"],
  ]);
  assert.deepEqual(pairs(aboutVersionRows("transmission", info("4.0.6 (38c164933e)", "RPC 18"))), [
    ["torro", "1.2.3"],
    ["Transmission", "4.0.6 (38c164933e)"],
    ["RPC version", "18"],
  ]);
  // An adapter's fallback ("Transmission" with no version) is not shown as a version.
  assert.equal(aboutVersionRows("transmission", info("Transmission", null))[1].value, null);
  // Before anything loads, the UI version is known and the client rows are pending.
  const empty = aboutVersionRows("deluge", null);
  assert.equal(empty[0].value, UI_VERSION);
  assert.equal(empty[0].fromClient, false);
  assert.ok(empty.slice(1).every((r) => r.fromClient && r.value === null));
}

type RpcMap = Record<string, unknown | Error>;

function mockRpc(map: RpcMap) {
  return async <T = unknown>(method: string): Promise<T> => {
    if (!(method in map)) throw new Error(`Unknown method: ${method}`);
    const value = map[method];
    if (value instanceof Error) throw value;
    return value as T;
  };
}

async function run() {
  {
    const info = await loadAboutInfo(
      mockRpc({
        "web.connected": true,
        "daemon.get_version": "2.1.1",
        "core.get_libtorrent_version": "2.0.9.0",
      })
    );
    assert.equal(info.uiVersion, pkg.version);
    assert.equal(info.connected, true);
    assert.equal(info.daemonVersion, "2.1.1");
    assert.equal(info.libtorrentVersion, "2.0.9.0");
  }

  {
    const info = await loadAboutInfo(mockRpc({ "web.connected": false }));
    assert.equal(info.uiVersion, pkg.version);
    assert.equal(info.connected, false);
    assert.equal(info.daemonVersion, null);
    assert.equal(info.libtorrentVersion, null);
  }

  {
    const info = await loadAboutInfo(
      mockRpc({
        "web.connected": true,
        "daemon.get_version": "2.1.1",
        "core.get_libtorrent_version": new Error("Unknown method"),
      })
    );
    assert.equal(info.connected, true);
    assert.equal(info.daemonVersion, "2.1.1");
    assert.equal(info.libtorrentVersion, null);
  }

  {
    const info = await loadAboutInfo(mockRpc({ "web.connected": new Error("offline") }));
    assert.equal(info.connected, false);
    assert.equal(info.daemonVersion, null);
    assert.equal(info.uiVersion, pkg.version);
  }
}

run()
  .then(() => {
    console.log("about tests passed");
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
