/** Browser-local layout for the filter sidebar, details panel, and torrent table columns. */

import { readLocalStorage, storageKey, writeLocalStorage } from "@/lib/storage";

export const SIDEBAR_WIDTH_STORAGE_KEY = storageKey("sidebar-width");
export const DETAILS_HEIGHT_STORAGE_KEY = storageKey("details-height");
export const DETAILS_DOCK_STORAGE_KEY = storageKey("details-dock");
export const DETAILS_WIDTH_STORAGE_KEY = storageKey("details-width");
export const TORRENT_COLUMN_WIDTHS_STORAGE_KEY = storageKey("torrent-column-widths");
/** Collapsed filter-sidebar group ids. Default is all expanded (empty set). */
export const SIDEBAR_COLLAPSED_GROUPS_STORAGE_KEY = storageKey("sidebar-collapsed-groups");

/** Default collapsed set: none (every group starts expanded). */
export function emptyCollapsedGroups(): Set<string> {
  return new Set();
}

export const SELECT_COLUMN_ID = "select";

export const SIDEBAR_DEFAULT_WIDTH = 224;
export const SIDEBAR_MIN_WIDTH = 160;
export const SIDEBAR_MAX_WIDTH = 480;
/** Leave at least this much room for the torrent table when resizing the sidebar. */
export const MAIN_MIN_WIDTH = 360;
/**
 * CSS custom property the shell sets to the desktop sidebar's width (0px when it is hidden).
 * The torrent list scrolls underneath the translucent sidebar and pads its content by this.
 */
export const TORRENT_LIST_INSET_VAR = "--torrent-list-inset";

/** Matches the previous CSS default `min(16rem, 36vh)`. */
export const DETAILS_DEFAULT_HEIGHT = 256;
export const DETAILS_MIN_HEIGHT = 120;
export const DETAILS_MAX_VH = 0.7;
/** Fallback cap when viewport height is unknown (parse / SSR). */
export const DETAILS_ABS_MAX = 4096;
/** Leave at least this much room for the torrent table when resizing details. */
export const TABLE_MIN_HEIGHT = 160;

export type DetailsDock = "bottom" | "right";
export const DETAILS_DEFAULT_DOCK: DetailsDock = "bottom";
export const DETAILS_DEFAULT_WIDTH = 400;
export const DETAILS_MIN_WIDTH = 280;
export const DETAILS_MAX_VW = 0.7;
/** Cap right-docked details at this fraction of the main (table + details) area. */
export const DETAILS_MAX_RATIO = DETAILS_MAX_VW;
/** Fallback cap when viewport width is unknown (parse / SSR). */
export const DETAILS_ABS_MAX_WIDTH = 4096;

export const COLUMN_MAX_WIDTH = 720;
export const COLUMN_MIN_WIDTH = 48;
export const SELECT_COLUMN_MIN_WIDTH = 32;
export const NAME_COLUMN_MIN_WIDTH = 96;
export const QUEUE_COLUMN_MIN_WIDTH = 36;

const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
  [SELECT_COLUMN_ID]: 36,
  queue: 44,
  name: 280,
  size: 88,
  progress: 148,
  status: 112,
  down: 88,
  up: 88,
  eta: 80,
  ratio: 64,
  seeds: 92,
  peers: 92,
  label: 96,
  avail: 72,
  added: 156,
  tracker: 140,
  save_path: 180,
  downloaded: 96,
  uploaded: 96,
  remaining: 96,
  complete_seen: 156,
  completed: 156,
  auto_managed: 108,
  down_limit: 96,
  up_limit: 96,
  seeds_peers: 92,
  last_transfer: 120,
};

export function defaultColumnWidth(id: string): number {
  return DEFAULT_COLUMN_WIDTHS[id] ?? 100;
}

export function minColumnWidth(id: string): number {
  if (id === SELECT_COLUMN_ID) return SELECT_COLUMN_MIN_WIDTH;
  if (id === "name") return NAME_COLUMN_MIN_WIDTH;
  if (id === "queue") return QUEUE_COLUMN_MIN_WIDTH;
  return COLUMN_MIN_WIDTH;
}

export function clampColumnWidth(width: number, id = ""): number {
  if (!Number.isFinite(width)) return defaultColumnWidth(id);
  const min = minColumnWidth(id);
  return Math.round(Math.min(COLUMN_MAX_WIDTH, Math.max(min, width)));
}

export function clampSidebarWidth(width: number, containerWidth?: number): number {
  if (!Number.isFinite(width)) return SIDEBAR_DEFAULT_WIDTH;
  let max = SIDEBAR_MAX_WIDTH;
  if (typeof containerWidth === "number" && Number.isFinite(containerWidth) && containerWidth > 0) {
    max = Math.min(max, Math.max(SIDEBAR_MIN_WIDTH, containerWidth - MAIN_MIN_WIDTH));
  }
  return Math.round(Math.min(max, Math.max(SIDEBAR_MIN_WIDTH, width)));
}

export function clampDetailsHeight(
  height: number,
  viewportHeight?: number,
  containerHeight?: number
): number {
  if (!Number.isFinite(height)) return DETAILS_DEFAULT_HEIGHT;
  let max = DETAILS_ABS_MAX;
  if (typeof viewportHeight === "number" && Number.isFinite(viewportHeight) && viewportHeight > 0) {
    max = Math.min(max, viewportHeight * DETAILS_MAX_VH);
  }
  if (typeof containerHeight === "number" && Number.isFinite(containerHeight) && containerHeight > 0) {
    max = Math.min(max, Math.max(DETAILS_MIN_HEIGHT, containerHeight - TABLE_MIN_HEIGHT));
  }
  return Math.round(Math.min(max, Math.max(DETAILS_MIN_HEIGHT, height)));
}

export function parseStoredSidebarWidth(raw: string | null | undefined): number {
  if (raw == null || raw === "") return SIDEBAR_DEFAULT_WIDTH;
  const value = Number(raw);
  return clampSidebarWidth(value);
}

export function parseStoredDetailsHeight(
  raw: string | null | undefined,
  viewportHeight?: number,
  containerHeight?: number
): number {
  if (raw == null || raw === "") return DETAILS_DEFAULT_HEIGHT;
  const value = Number(raw);
  return clampDetailsHeight(value, viewportHeight, containerHeight);
}

export function clampDetailsWidth(
  width: number,
  viewportWidth?: number,
  containerWidth?: number
): number {
  if (!Number.isFinite(width)) return DETAILS_DEFAULT_WIDTH;
  let max = DETAILS_ABS_MAX_WIDTH;
  if (typeof viewportWidth === "number" && Number.isFinite(viewportWidth) && viewportWidth > 0) {
    max = Math.min(max, viewportWidth * DETAILS_MAX_VW);
  }
  if (typeof containerWidth === "number" && Number.isFinite(containerWidth) && containerWidth > 0) {
    max = Math.min(max, Math.max(DETAILS_MIN_WIDTH, containerWidth - MAIN_MIN_WIDTH));
  }
  return Math.round(Math.min(max, Math.max(DETAILS_MIN_WIDTH, width)));
}

export function parseStoredDetailsWidth(
  raw: string | null | undefined,
  viewportWidth?: number,
  containerWidth?: number
): number {
  if (raw == null || raw === "") return DETAILS_DEFAULT_WIDTH;
  const value = Number(raw);
  return clampDetailsWidth(value, viewportWidth, containerWidth);
}

export function parseStoredDetailsDock(raw: string | null | undefined): DetailsDock {
  return raw === "right" ? "right" : DETAILS_DEFAULT_DOCK;
}

export function parseStoredColumnWidths(
  raw: string | null | undefined
): Record<string, number> {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!key || typeof value !== "number" || !Number.isFinite(value)) continue;
      out[key] = clampColumnWidth(value, key);
    }
    return out;
  } catch {
    return {};
  }
}

export function parseStoredCollapsedGroups(raw: string | null | undefined): Set<string> {
  if (!raw) return emptyCollapsedGroups();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return emptyCollapsedGroups();
    return new Set(
      parsed.filter((value): value is string => typeof value === "string" && value.length > 0)
    );
  } catch {
    return emptyCollapsedGroups();
  }
}

export function serializeCollapsedGroups(ids: Iterable<string>): string[] {
  return [...new Set([...ids].filter((id) => id.length > 0))].sort();
}

export function toggleCollapsedGroup(collapsed: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(collapsed);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export function loadSidebarCollapsedGroups(): Set<string> {
  return parseStoredCollapsedGroups(readLocalStorage(SIDEBAR_COLLAPSED_GROUPS_STORAGE_KEY));
}

export function saveSidebarCollapsedGroups(ids: Iterable<string>) {
  writeLocalStorage(
    SIDEBAR_COLLAPSED_GROUPS_STORAGE_KEY,
    JSON.stringify(serializeCollapsedGroups(ids))
  );
}

export function loadSidebarWidth(): number {
  return parseStoredSidebarWidth(readLocalStorage(SIDEBAR_WIDTH_STORAGE_KEY));
}

export function saveSidebarWidth(width: number) {
  writeLocalStorage(SIDEBAR_WIDTH_STORAGE_KEY, String(clampSidebarWidth(width)));
}

export function loadDetailsHeight(): number {
  return parseStoredDetailsHeight(
    readLocalStorage(DETAILS_HEIGHT_STORAGE_KEY),
    typeof window === "undefined" ? undefined : window.innerHeight
  );
}

export function saveDetailsHeight(height: number) {
  writeLocalStorage(
    DETAILS_HEIGHT_STORAGE_KEY,
    String(clampDetailsHeight(height, typeof window === "undefined" ? undefined : window.innerHeight))
  );
}

export function loadDetailsDock(): DetailsDock {
  return parseStoredDetailsDock(readLocalStorage(DETAILS_DOCK_STORAGE_KEY));
}

export function saveDetailsDock(dock: DetailsDock) {
  writeLocalStorage(DETAILS_DOCK_STORAGE_KEY, parseStoredDetailsDock(dock));
}

export function loadDetailsWidth(): number {
  return parseStoredDetailsWidth(
    readLocalStorage(DETAILS_WIDTH_STORAGE_KEY),
    typeof window === "undefined" ? undefined : window.innerWidth
  );
}

export function saveDetailsWidth(width: number) {
  writeLocalStorage(
    DETAILS_WIDTH_STORAGE_KEY,
    String(clampDetailsWidth(width, typeof window === "undefined" ? undefined : window.innerWidth))
  );
}

export function loadTorrentColumnWidths(): Record<string, number> {
  return parseStoredColumnWidths(readLocalStorage(TORRENT_COLUMN_WIDTHS_STORAGE_KEY));
}

export function saveTorrentColumnWidths(widths: Record<string, number>) {
  const clamped: Record<string, number> = {};
  for (const [key, value] of Object.entries(widths)) {
    clamped[key] = clampColumnWidth(value, key);
  }
  writeLocalStorage(TORRENT_COLUMN_WIDTHS_STORAGE_KEY, JSON.stringify(clamped));
}

export function columnWidthFor(id: string, stored: Record<string, number> | undefined): number {
  const value = stored?.[id];
  return value == null ? defaultColumnWidth(id) : clampColumnWidth(value, id);
}

/** Height of the activity panel at the foot of the desktop sidebar, set by dragging its top edge. */
export const ACTIVITY_PANEL_HEIGHT_STORAGE_KEY = storageKey("activity-height");
export const ACTIVITY_PANEL_DEFAULT_HEIGHT = 150;
/** The header and both rates. */
export const ACTIVITY_PANEL_MIN_HEIGHT = 76;
export const ACTIVITY_PANEL_MAX_HEIGHT = 420;
/** The filters above keep at least this much of the sidebar. */
export const ACTIVITY_PANEL_SIDEBAR_RESERVE = 240;

export function clampActivityPanelHeight(height: number, sidebarHeight?: number): number {
  if (!Number.isFinite(height)) return ACTIVITY_PANEL_DEFAULT_HEIGHT;
  let max = ACTIVITY_PANEL_MAX_HEIGHT;
  if (typeof sidebarHeight === "number" && Number.isFinite(sidebarHeight) && sidebarHeight > 0) {
    max = Math.min(max, Math.max(ACTIVITY_PANEL_MIN_HEIGHT, sidebarHeight - ACTIVITY_PANEL_SIDEBAR_RESERVE));
  }
  return Math.round(Math.min(max, Math.max(ACTIVITY_PANEL_MIN_HEIGHT, height)));
}

export function parseStoredActivityPanelHeight(raw: string | null | undefined): number {
  if (raw == null || raw === "") return ACTIVITY_PANEL_DEFAULT_HEIGHT;
  return clampActivityPanelHeight(Number(raw));
}

export function loadActivityPanelHeight(): number {
  return parseStoredActivityPanelHeight(readLocalStorage(ACTIVITY_PANEL_HEIGHT_STORAGE_KEY));
}

export function saveActivityPanelHeight(height: number) {
  writeLocalStorage(ACTIVITY_PANEL_HEIGHT_STORAGE_KEY, String(clampActivityPanelHeight(height)));
}

export type ActivityPanelLayout = {
  /** A rate graph filling the spare height. */
  graph: boolean;
  /** Downloaded and uploaded totals. */
  totals: boolean;
  /** Connections and DHT nodes as rows (otherwise the count sits in the header). */
  details: boolean;
  /** Free disk space and the external IP. */
  host: boolean;
};

/**
 * What the activity panel shows at a given height: always the header and the
 * two rates, then a graph, then totals, then connection details, then free
 * space and the external IP, each once there is room for it with the graph
 * still readable.
 */
export function activityPanelLayout(height: number): ActivityPanelLayout {
  return {
    graph: height >= 104,
    totals: height >= 200,
    details: height >= 250,
    host: height >= 300,
  };
}

/** The column that takes the list's spare width on wide windows. */
export const FILL_COLUMN_ID = "name";

/**
 * How much wider than its own width the fill column (Name) is drawn: the
 * space the list has beyond the sum of its columns, so wide windows show more
 * of each name instead of an empty band on the right. Zero when the columns
 * already fill or overflow the list.
 */
export function fillColumnExtra(available: number, tableMinWidth: number): number {
  if (!Number.isFinite(available) || !Number.isFinite(tableMinWidth)) return 0;
  return Math.max(0, Math.floor(available - tableMinWidth));
}

/**
 * The saved width after dragging a column's edge by `dx`. A stretched Name
 * column (`shownWidth` above its saved width) widens from the width on screen,
 * so the drag shows at once; dragged inward it only lowers its saved minimum,
 * never raises it; and a widening past the column's maximum keeps the saved
 * width rather than raising it to the cap.
 */
export function resizedColumnWidth(
  id: string,
  storedWidth: number,
  dx: number,
  shownWidth?: number
): number {
  const stretched = shownWidth != null && Number.isFinite(shownWidth) && shownWidth > storedWidth;
  if (!stretched || dx <= 0) return clampColumnWidth(storedWidth + dx, id);
  const wanted = shownWidth + dx;
  const next = clampColumnWidth(wanted, id);
  return next < wanted ? storedWidth : next;
}
