import assert from "node:assert/strict";
import {
  ADMIN_DEMO_DEFAULT_COUNT,
  ADMIN_DEMO_MAX_COUNT,
  SYNTHETIC_TRACKERS,
  adminDemoCacheKey,
  clampAdminDemoConfig,
  encodeAdminDemoHeader,
  generateSyntheticTorrentSpecs,
  parseAdminDemoHeader,
  requestForcesDemo,
  DEMO_SESSION_HEADER,
  STORAGE_DEMO_SESSION,
} from "./admin-catalog";
import { readFileSync } from "node:fs";
import { storageKey } from "../storage";

assert.equal(storageKey("admin-demo"), "torro:admin-demo");

{
  const cfg = clampAdminDemoConfig({
    enabled: true,
    count: 50_000,
    seed: 3.2,
    seedingPct: 120,
    downloadingPct: -4,
    pausedPct: 10,
  });
  assert.equal(cfg.enabled, true);
  assert.equal(cfg.count, ADMIN_DEMO_MAX_COUNT);
  assert.equal(cfg.seed, 3);
  assert.equal(cfg.seedingPct, 100);
  assert.equal(cfg.downloadingPct, 0);
  assert.equal(cfg.pausedPct, 10);
}

{
  const header = encodeAdminDemoHeader({
    enabled: true,
    count: 2000,
    seed: 1,
    seedingPct: 55,
    downloadingPct: 30,
    pausedPct: 10,
  });
  const parsed = parseAdminDemoHeader(header);
  assert.ok(parsed);
  assert.equal(parsed.count, ADMIN_DEMO_DEFAULT_COUNT);
  assert.equal(parseAdminDemoHeader(null), null);
  assert.equal(parseAdminDemoHeader(encodeAdminDemoHeader({ ...parsed!, enabled: false })), null);
}

{
  const specs = generateSyntheticTorrentSpecs({
    enabled: true,
    count: 80,
    seed: 7,
    seedingPct: 50,
    downloadingPct: 30,
    pausedPct: 15,
  });
  assert.equal(specs.length, 80);
  assert.equal(new Set(specs.map((s) => s.hash)).size, 80);
  assert.equal(new Set(specs.map((s) => s.name)).size, 80);
  assert.ok(specs.some((s) => s.name.includes("&") && !s.name.includes("&amp;")));
  assert.ok(specs.some((s) => s.state === "Downloading"));
  assert.ok(specs.some((s) => s.state === "Seeding"));
  assert.ok(specs.some((s) => s.state === "Paused"));
  const hosts = new Set(specs.map((s) => s.tracker));
  assert.ok(hosts.size <= SYNTHETIC_TRACKERS.length);
  assert.ok(hosts.size >= 8);
}

{
  const a = generateSyntheticTorrentSpecs({
    enabled: true,
    count: 40,
    seed: 99,
    seedingPct: 55,
    downloadingPct: 30,
    pausedPct: 10,
  });
  const b = generateSyntheticTorrentSpecs({
    enabled: true,
    count: 40,
    seed: 99,
    seedingPct: 55,
    downloadingPct: 30,
    pausedPct: 10,
  });
  assert.deepEqual(
    a.map((s) => [s.hash, s.name, s.state]),
    b.map((s) => [s.hash, s.name, s.state])
  );
  const cfg = {
    enabled: true,
    count: 40,
    seed: 99,
    seedingPct: 55,
    downloadingPct: 30,
    pausedPct: 10,
  };
  assert.equal(adminDemoCacheKey(cfg), adminDemoCacheKey({ ...cfg, enabled: false }));
}

// Demo sessions are marked explicitly instead of being inferred from a missing server URL.
{
  assert.equal(DEMO_SESSION_HEADER, "x-torro-demo");
  assert.equal(STORAGE_DEMO_SESSION, "torro:demo-session");
  assert.equal(requestForcesDemo(new Headers()), false);
  assert.equal(requestForcesDemo(new Headers({ "x-torro-demo": "1" })), true);
  assert.equal(requestForcesDemo(new Headers({ "x-torro-demo": "true" })), false);
  assert.equal(
    requestForcesDemo(new Headers({ "x-torro-admin-demo": JSON.stringify({ enabled: true }) })),
    true
  );
  // The header's name before the rename is still accepted, so a tab opened before an update keeps working.
  assert.equal(
    requestForcesDemo(new Headers({ "x-nova-admin-demo": JSON.stringify({ enabled: true }) })),
    true
  );
  assert.equal(
    requestForcesDemo(new Headers({ "x-torro-admin-demo": JSON.stringify({ enabled: false }) })),
    false
  );

  // The browser client must return the marker before it attaches any saved server details.
  const client = readFileSync(new URL("../deluge/client.ts", import.meta.url), "utf8");
  const marker = client.indexOf('headers[DEMO_SESSION_HEADER] = "1";');
  assert.ok(marker > 0, "client sends the demo marker");
  for (const header of ["X-Deluge-URL", "X-Transmission-URL", "X-QBittorrent-URL", "X-Transmission-Password"]) {
    const at = client.indexOf(`headers["${header}"]`);
    assert.ok(at > marker, `${header} is only attached after the demo-session return`);
  }
  assert.match(client, /if \(getStoredDemoSession\(\)\) \{\s*headers\[DEMO_SESSION_HEADER\] = "1";\s*return headers;/);
  assert.match(client, /"auth\.delete_session"\) \{[^}]*setStoredDemoSession\(false\);/);

  // Folders used in either kind of demo stay out of a saved real server's folder history.
  const folders = readFileSync(new URL("../deluge/location-history-store.ts", import.meta.url), "utf8");
  assert.match(
    folders,
    /getStoredAdminDemo\(\)\.enabled \|\| getStoredDemoSession\(\)\) \{\s*return locationHistoryScope\(kind, "demo"\);/
  );
}

console.log("admin-catalog tests passed");
