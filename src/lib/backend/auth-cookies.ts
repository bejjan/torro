/**
 * Cookies that keep a Transmission or qBittorrent sign-in for this browser.
 * The `nova_*` names are from before the rename to torro: they are still read,
 * so nobody is signed out by the update, and both names are cleared on sign-out.
 */
export const QB_AUTH_COOKIE = "torro_qb_auth";
export const LEGACY_QB_AUTH_COOKIE = "nova_qb_auth";
export const TX_AUTH_COOKIE = "torro_tx_auth";
export const LEGACY_TX_AUTH_COOKIE = "nova_tx_auth";

/** Set-Cookie values that clear a sign-in cookie under its current and its old name. */
export function clearAuthCookies(current: string, legacy: string): string[] {
  return [current, legacy].map((name) => `${name}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
}
