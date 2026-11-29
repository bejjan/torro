import assert from "node:assert/strict";
import {
  isQbittorrentLoginOk,
  qbittorrentSessionCookieHeader,
  resolveQbittorrentTarget,
} from "./proxy";

assert.equal(
  qbittorrentSessionCookieHeader("torro_qb_auth=abc; SID=session; theme=dark"),
  "SID=session"
);
assert.equal(
  qbittorrentSessionCookieHeader("QBT_SID_8080=abc; torro_qb_auth=nope"),
  "QBT_SID_8080=abc"
);
assert.equal(qbittorrentSessionCookieHeader("torro_qb_auth=abc"), undefined);
assert.equal(qbittorrentSessionCookieHeader(null), undefined);

assert.equal(isQbittorrentLoginOk("Ok."), true);
assert.equal(isQbittorrentLoginOk("Ok"), true);
assert.equal(isQbittorrentLoginOk(null), false);
assert.equal(isQbittorrentLoginOk(null, ["QBT_SID_8080=abc; Path=/"]), true);
assert.equal(isQbittorrentLoginOk(null, ["SID=abc"]), true);
assert.equal(isQbittorrentLoginOk(null, ["torro_qb_auth=nope"]), false);

// A demo session must reach the demo backend even when a server URL is sent or saved.
{
  const req = (headers: Record<string, string>) => ({ headers: new Headers(headers) }) as never;
  const real = resolveQbittorrentTarget(req({ "x-qbittorrent-url": "http://192.168.1.10:8080" }));
  assert.equal(real.demo, false);
  assert.notEqual(real.target, "");
  const demo = resolveQbittorrentTarget(req({ "x-qbittorrent-url": "http://192.168.1.10:8080", "x-torro-demo": "1" }));
  assert.deepEqual(demo, { target: "", demo: true });
  const loadTest = resolveQbittorrentTarget(
    req({ "x-qbittorrent-url": "http://192.168.1.10:8080", "x-torro-admin-demo": JSON.stringify({ enabled: true, count: 5 }) })
  );
  assert.deepEqual(loadTest, { target: "", demo: true });
  // Only the exact marker counts.
  assert.equal(resolveQbittorrentTarget(req({ "x-qbittorrent-url": "http://192.168.1.10:8080", "x-torro-demo": "0" })).demo, false);
}

console.log("qbittorrent proxy tests passed");
