import assert from "node:assert/strict";
import {
  clearAuthCookies,
  LEGACY_QB_AUTH_COOKIE,
  LEGACY_TX_AUTH_COOKIE,
  QB_AUTH_COOKIE,
  TX_AUTH_COOKIE,
} from "./auth-cookies";
import { transmissionAuthHeader } from "../transmission/proxy";
import { qbittorrentCredentials } from "../qbittorrent/proxy";

assert.equal(QB_AUTH_COOKIE, "torro_qb_auth");
assert.equal(TX_AUTH_COOKIE, "torro_tx_auth");
assert.equal(LEGACY_QB_AUTH_COOKIE, "nova_qb_auth");
assert.equal(LEGACY_TX_AUTH_COOKIE, "nova_tx_auth");

// Sign-out clears both names.
assert.deepEqual(clearAuthCookies(TX_AUTH_COOKIE, LEGACY_TX_AUTH_COOKIE), [
  "torro_tx_auth=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
  "nova_tx_auth=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax",
]);

const req = (cookie: string) => ({ headers: new Headers({ cookie }) }) as never;
const token = Buffer.from("admin:pw").toString("base64");

// A sign-in cookie from before the rename still signs the browser in.
assert.equal(transmissionAuthHeader(req(`nova_tx_auth=${token}`)), `Basic ${token}`);
assert.deepEqual(qbittorrentCredentials(req(`nova_qb_auth=${token}`)), { username: "admin", password: "pw" });

// The current name is used, and wins when both are present.
const other = Buffer.from("new:pw2").toString("base64");
assert.equal(transmissionAuthHeader(req(`torro_tx_auth=${other}; nova_tx_auth=${token}`)), `Basic ${other}`);
assert.deepEqual(qbittorrentCredentials(req(`torro_qb_auth=${other}; nova_qb_auth=${token}`)), {
  username: "new",
  password: "pw2",
});

console.log("auth cookie tests passed");
