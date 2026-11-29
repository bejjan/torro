import packageJson from "../../../package.json";
import { clientDisplayName, type ClientKind } from "@/lib/backend/client-kind";

export const ABOUT_APP_NAME = "torro";
export const ABOUT_TAGLINE = "A modern web UI for Deluge, Transmission, and qBittorrent.";
export const ABOUT_LICENSE = "GPL-3.0";
export const ABOUT_LICENSE_URL = "https://www.gnu.org/licenses/gpl-3.0.html";
export const ABOUT_PROJECT_LABEL = "Deluge website";
export const ABOUT_PROJECT_URL = "https://www.deluge-torrent.org/";
export const ABOUT_TRANSMISSION_LABEL = "Transmission website";
export const ABOUT_TRANSMISSION_URL = "https://transmissionbt.com/";
export const ABOUT_QBITTORRENT_LABEL = "qBittorrent website";
export const ABOUT_QBITTORRENT_URL = "https://www.qbittorrent.org/";
export const ABOUT_NOT_CONNECTED = "Not connected";
export const ABOUT_UNAVAILABLE = "Unavailable";

/** UI version from package.json. */
export const UI_VERSION: string = packageJson.version;

/**
 * Deluge-shaped RPC methods. Deluge 2 serves the daemon version as
 * `daemon.get_version`; there is no `core.get_version`.
 */
export const ABOUT_RPC = {
  connected: "web.connected",
  daemonVersion: "daemon.get_version",
  libtorrentVersion: "core.get_libtorrent_version",
} as const;

/** The project website linked from the About dialog, per connected client. */
export const ABOUT_CLIENT_LINKS: Record<ClientKind, { label: string; url: string }> = {
  deluge: { label: ABOUT_PROJECT_LABEL, url: ABOUT_PROJECT_URL },
  transmission: { label: ABOUT_TRANSMISSION_LABEL, url: ABOUT_TRANSMISSION_URL },
  qbittorrent: { label: ABOUT_QBITTORRENT_LABEL, url: ABOUT_QBITTORRENT_URL },
};

export type AboutRpc = <T = unknown>(method: string, params?: unknown[]) => Promise<T>;

export type AboutInfo = {
  uiVersion: string;
  connected: boolean;
  daemonVersion: string | null;
  libtorrentVersion: string | null;
};

export type AboutVersionRow = {
  label: string;
  value: string | null;
  /** The value comes from the connected client, so it needs a connection. */
  fromClient: boolean;
};

function versionString(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

async function tryVersion(call: AboutRpc, method: string): Promise<string | null> {
  try {
    return versionString(await call(method));
  } catch {
    return null;
  }
}

export async function loadAboutInfo(call: AboutRpc, uiVersion = UI_VERSION): Promise<AboutInfo> {
  let connected = false;
  try {
    connected = Boolean(await call<boolean>(ABOUT_RPC.connected));
  } catch {
    connected = false;
  }

  if (!connected) {
    return {
      uiVersion,
      connected: false,
      daemonVersion: null,
      libtorrentVersion: null,
    };
  }

  const [daemonVersion, libtorrentVersion] = await Promise.all([
    tryVersion(call, ABOUT_RPC.daemonVersion),
    tryVersion(call, ABOUT_RPC.libtorrentVersion),
  ]);

  return {
    uiVersion,
    connected: true,
    daemonVersion,
    libtorrentVersion,
  };
}

/** "v5.0.2" → "5.0.2"; a bare client name (an adapter's fallback) is no version. */
function clientVersion(kind: ClientKind, value: string | null | undefined): string | null {
  if (!value) return null;
  if (value === clientDisplayName(kind)) return null;
  return value.replace(/^v(?=\d)/, "");
}

/**
 * Rows for the About dialog, labelled after the connected client: Deluge and
 * qBittorrent report libtorrent, Transmission reports its RPC version.
 */
export function aboutVersionRows(kind: ClientKind, info: AboutInfo | null): AboutVersionRow[] {
  const rows: AboutVersionRow[] = [
    { label: ABOUT_APP_NAME, value: info?.uiVersion ?? UI_VERSION, fromClient: false },
    {
      label: clientDisplayName(kind),
      value: clientVersion(kind, info?.daemonVersion),
      fromClient: true,
    },
  ];
  if (kind === "transmission") {
    rows.push({
      label: "RPC version",
      value: info?.libtorrentVersion?.replace(/^RPC\s+/i, "") || null,
      fromClient: true,
    });
  } else {
    rows.push({ label: "libtorrent", value: info?.libtorrentVersion ?? null, fromClient: true });
  }
  return rows;
}
