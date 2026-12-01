import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  resizedColumnWidth,
  fillColumnExtra,
  ACTIVITY_PANEL_DEFAULT_HEIGHT,
  ACTIVITY_PANEL_MAX_HEIGHT,
  ACTIVITY_PANEL_MIN_HEIGHT,
  activityPanelLayout,
  clampActivityPanelHeight,
  parseStoredActivityPanelHeight,
  COLUMN_MAX_WIDTH,
  DETAILS_ABS_MAX,
  DETAILS_ABS_MAX_WIDTH,
  DETAILS_DEFAULT_DOCK,
  DETAILS_DEFAULT_HEIGHT,
  DETAILS_DEFAULT_WIDTH,
  DETAILS_DOCK_STORAGE_KEY,
  DETAILS_HEIGHT_STORAGE_KEY,
  DETAILS_MAX_RATIO,
  DETAILS_MAX_VH,
  DETAILS_MIN_HEIGHT,
  DETAILS_MIN_WIDTH,
  DETAILS_WIDTH_STORAGE_KEY,
  MAIN_MIN_WIDTH,
  SELECT_COLUMN_ID,
  SIDEBAR_COLLAPSED_GROUPS_STORAGE_KEY,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  TABLE_MIN_HEIGHT,
  clampColumnWidth,
  clampDetailsHeight,
  clampDetailsWidth,
  clampSidebarWidth,
  columnWidthFor,
  defaultColumnWidth,
  minColumnWidth,
  emptyCollapsedGroups,
  parseStoredCollapsedGroups,
  parseStoredColumnWidths,
  parseStoredDetailsDock,
  parseStoredDetailsHeight,
  parseStoredDetailsWidth,
  parseStoredSidebarWidth,
  serializeCollapsedGroups,
  toggleCollapsedGroup,
} from "./ui-layout";

assert.equal(clampSidebarWidth(Number.NaN), SIDEBAR_DEFAULT_WIDTH);
assert.equal(clampSidebarWidth(80), SIDEBAR_MIN_WIDTH);
assert.equal(clampSidebarWidth(900), SIDEBAR_MAX_WIDTH);
assert.equal(clampSidebarWidth(200), 200);

{
  const container = SIDEBAR_MIN_WIDTH + MAIN_MIN_WIDTH + 40;
  assert.equal(clampSidebarWidth(480, container), container - MAIN_MIN_WIDTH);
}

assert.equal(parseStoredSidebarWidth(null), SIDEBAR_DEFAULT_WIDTH);
assert.equal(parseStoredSidebarWidth(""), SIDEBAR_DEFAULT_WIDTH);
assert.equal(parseStoredSidebarWidth("not-a-number"), SIDEBAR_DEFAULT_WIDTH);
assert.equal(parseStoredSidebarWidth("240"), 240);
assert.equal(parseStoredSidebarWidth("12"), SIDEBAR_MIN_WIDTH);

assert.equal(clampColumnWidth(Number.NaN, "size"), defaultColumnWidth("size"));
assert.equal(clampColumnWidth(10, "size"), minColumnWidth("size"));
assert.equal(clampColumnWidth(2000, "name"), COLUMN_MAX_WIDTH);
assert.equal(clampColumnWidth(20, SELECT_COLUMN_ID), minColumnWidth(SELECT_COLUMN_ID));
assert.equal(clampColumnWidth(20, "name"), minColumnWidth("name"));
assert.equal(clampColumnWidth(20, "queue"), minColumnWidth("queue"));

assert.deepEqual(parseStoredColumnWidths(null), {});
assert.deepEqual(parseStoredColumnWidths(""), {});
assert.deepEqual(parseStoredColumnWidths("[]"), {});
assert.deepEqual(parseStoredColumnWidths("not-json"), {});
assert.deepEqual(parseStoredColumnWidths(JSON.stringify({ name: 320, size: 10 })), {
  name: 320,
  size: minColumnWidth("size"),
});
assert.deepEqual(parseStoredColumnWidths(JSON.stringify({ name: "wide" })), {});

assert.equal(columnWidthFor("name", {}), defaultColumnWidth("name"));
assert.equal(columnWidthFor("name", { name: 400 }), 400);
assert.equal(defaultColumnWidth("unknown-col"), 100);

assert.equal(SIDEBAR_COLLAPSED_GROUPS_STORAGE_KEY, "torro:sidebar-collapsed-groups");
assert.deepEqual([...emptyCollapsedGroups()], []);
assert.deepEqual([...parseStoredCollapsedGroups(null)], []);
assert.deepEqual([...parseStoredCollapsedGroups("")], []);
assert.deepEqual([...parseStoredCollapsedGroups("not-json")], []);
assert.deepEqual([...parseStoredCollapsedGroups("{}")], []);
assert.deepEqual([...parseStoredCollapsedGroups("[]")], []);
assert.deepEqual([...parseStoredCollapsedGroups(JSON.stringify(["state", "", 3, "labels"]))], [
  "state",
  "labels",
]);
assert.deepEqual(serializeCollapsedGroups(["labels", "state", "labels", ""]), ["labels", "state"]);
{
  const collapsed = toggleCollapsedGroup(new Set(), "trackers");
  assert.deepEqual([...collapsed], ["trackers"]);
  assert.deepEqual([...toggleCollapsedGroup(collapsed, "trackers")], []);
}

assert.equal(DETAILS_HEIGHT_STORAGE_KEY, "torro:details-height");
assert.equal(clampDetailsHeight(Number.NaN), DETAILS_DEFAULT_HEIGHT);
assert.equal(clampDetailsHeight(50), DETAILS_MIN_HEIGHT);
assert.equal(clampDetailsHeight(9000), DETAILS_ABS_MAX);
assert.equal(clampDetailsHeight(200), 200);
assert.equal(clampDetailsHeight(900, 1000), Math.round(1000 * DETAILS_MAX_VH));
assert.equal(clampDetailsHeight(400, 1000, 400), 400 - TABLE_MIN_HEIGHT);
assert.equal(clampDetailsHeight(50, 1000, 400), DETAILS_MIN_HEIGHT);

assert.equal(parseStoredDetailsHeight(null), DETAILS_DEFAULT_HEIGHT);
assert.equal(parseStoredDetailsHeight(""), DETAILS_DEFAULT_HEIGHT);
assert.equal(parseStoredDetailsHeight("not-a-number"), DETAILS_DEFAULT_HEIGHT);
assert.equal(parseStoredDetailsHeight("200"), 200);
assert.equal(parseStoredDetailsHeight("12"), DETAILS_MIN_HEIGHT);
assert.equal(parseStoredDetailsHeight("900", 1000), Math.round(1000 * DETAILS_MAX_VH));

assert.equal(DETAILS_DOCK_STORAGE_KEY, "torro:details-dock");
assert.equal(DETAILS_WIDTH_STORAGE_KEY, "torro:details-width");
assert.equal(parseStoredDetailsDock(null), DETAILS_DEFAULT_DOCK);
assert.equal(parseStoredDetailsDock(""), "bottom");
assert.equal(parseStoredDetailsDock("bottom"), "bottom");
assert.equal(parseStoredDetailsDock("right"), "right");
assert.equal(parseStoredDetailsDock("side"), "bottom");

assert.equal(clampDetailsWidth(Number.NaN), DETAILS_DEFAULT_WIDTH);
assert.equal(clampDetailsWidth(50), DETAILS_MIN_WIDTH);
assert.equal(clampDetailsWidth(9000), DETAILS_ABS_MAX_WIDTH);
assert.equal(clampDetailsWidth(400), 400);
assert.equal(clampDetailsWidth(900, 1000), Math.round(1000 * DETAILS_MAX_RATIO));
{
  const container = DETAILS_MIN_WIDTH + MAIN_MIN_WIDTH + 40;
  assert.equal(clampDetailsWidth(900, 2000, container), container - MAIN_MIN_WIDTH);
}
assert.equal(clampDetailsWidth(800, 2000, 1000), 1000 - MAIN_MIN_WIDTH);
assert.equal(clampDetailsWidth(100, 1000, 400), DETAILS_MIN_WIDTH);

assert.equal(parseStoredDetailsWidth(null), DETAILS_DEFAULT_WIDTH);
assert.equal(parseStoredDetailsWidth(""), DETAILS_DEFAULT_WIDTH);
assert.equal(parseStoredDetailsWidth("not-a-number"), DETAILS_DEFAULT_WIDTH);
assert.equal(parseStoredDetailsWidth("400"), 400);
assert.equal(parseStoredDetailsWidth("12"), DETAILS_MIN_WIDTH);
assert.equal(parseStoredDetailsWidth("900", 1000), Math.round(1000 * DETAILS_MAX_RATIO));

{
  const here = dirname(fileURLToPath(import.meta.url));
  const shell = readFileSync(join(here, "../../components/app/torrent-shell.tsx"), "utf8");
  assert.match(shell, /"sidebar" : "row"/);
  assert.match(shell, /Resize torrent details/);
  assert.match(shell, /loadDetailsHeight/);
  assert.match(shell, /saveDetailsHeight/);
  assert.match(shell, /resizeDetails/);
  assert.match(shell, /height - dy/);
  assert.match(shell, /loadDetailsWidth/);
  assert.match(shell, /saveDetailsWidth/);
  assert.match(shell, /loadDetailsDock/);
  assert.match(shell, /saveDetailsDock/);
  assert.match(shell, /resizeDetailsWidth/);
  assert.match(shell, /width - dx/);
  assert.match(shell, /edge=\{paneDock === "right" \? "start" : "end"\}/);
  assert.match(shell, /variant=\{paneDock === "right" \? "sidebar" : "row"\}/);
  assert.doesNotMatch(shell, /before:hidden/);
  assert.doesNotMatch(shell, /hover:bg-sidebar-border/);
  assert.match(shell, /data-details-dock=\{paneDock\}/);
  assert.match(shell, /detailsDock === "right"/);
  assert.match(shell, /onDockChange=\{changeDetailsDock\}/);
  // The docked pane follows usePanePresence: it animates open and closed, staying mounted while it closes.
  assert.match(shell, /!mobile && paneId/);
  assert.match(shell, /usePanePresence\(\s*mobile \? null : primary,/);
  // Docked right it overlays the list rather than taking its width.
  assert.match(shell, /"absolute inset-y-0 right-0 z-30 border-l bg-background shadow-xl"/);
  assert.match(shell, /className="relative flex min-h-0 min-w-0 flex-1 flex-col"/);
  assert.match(shell, /variant="panel"/);
  assert.match(shell, /<Dialog open=\{detailsOpen\}/);
  assert.match(shell, /variant="dialog"/);
  assert.match(shell, /onAct=\{act\}/);
  assert.match(shell, /onRemove=\{openRemove\}/);
  assert.match(shell, /onMove=\{openMove\}/);
  assert.doesNotMatch(shell, /Sheet open=\{detailsOpen\}/);
  assert.doesNotMatch(shell, /h-\[min\(16rem,36vh\)\]/);

  const handle = readFileSync(join(here, "../../components/app/drag-resize-handle.tsx"), "utf8");
  assert.match(handle, /variant === "row"/);
  assert.match(handle, /ev\.clientY/);
  assert.match(handle, /cursor-row-resize/);
  assert.match(handle, /edge === "start"/);
  assert.match(handle, /left-0 w-2 -translate-x-1\/2/);
  assert.match(handle, /aria-orientation=\{vertical \? "horizontal" : "vertical"\}/);
}

// Activity panel: clamped, kept off the filters, and showing more as it grows.
{
  assert.equal(clampActivityPanelHeight(Number.NaN), ACTIVITY_PANEL_DEFAULT_HEIGHT);
  assert.equal(clampActivityPanelHeight(10), ACTIVITY_PANEL_MIN_HEIGHT);
  assert.equal(clampActivityPanelHeight(9999), ACTIVITY_PANEL_MAX_HEIGHT);
  assert.equal(clampActivityPanelHeight(300, 400), 160, "the filters keep 240px");
  assert.equal(clampActivityPanelHeight(300, 200), ACTIVITY_PANEL_MIN_HEIGHT, "never below the minimum");
  assert.equal(parseStoredActivityPanelHeight(null), ACTIVITY_PANEL_DEFAULT_HEIGHT);
  assert.equal(parseStoredActivityPanelHeight("junk"), ACTIVITY_PANEL_DEFAULT_HEIGHT);
  assert.equal(parseStoredActivityPanelHeight("180"), 180);
  assert.deepEqual(activityPanelLayout(60), { graph: false, totals: false, details: false, host: false });
  assert.deepEqual(activityPanelLayout(150), { graph: true, totals: false, details: false, host: false });
  assert.deepEqual(activityPanelLayout(220), { graph: true, totals: true, details: false, host: false });
  assert.deepEqual(activityPanelLayout(270), { graph: true, totals: true, details: true, host: false });
  assert.deepEqual(activityPanelLayout(320), { graph: true, totals: true, details: true, host: true });
}

// Wide windows: the Name column takes the spare width.
assert.equal(fillColumnExtra(2000, 1580), 420);
assert.equal(fillColumnExtra(1500, 1580), 0, "nothing spare when the columns overflow");
assert.equal(fillColumnExtra(1580.7, 1580), 0, "whole pixels only");
assert.equal(fillColumnExtra(Number.NaN, 1580), 0);
// Dragging a stretched Name column (shown 600, saved 280).
assert.equal(resizedColumnWidth("name", 280, 50, 600), 650, "outward: from the width on screen");
assert.equal(resizedColumnWidth("name", 280, -50, 600), 230, "inward: only lowers the saved minimum");
assert.equal(resizedColumnWidth("name", 280, 50, 1133), 280, "past the maximum: keeps the saved width");
// Not stretched: as before.
assert.equal(resizedColumnWidth("name", 280, 50, 280), 330);
assert.equal(resizedColumnWidth("name", 280, -50), 230);
assert.equal(resizedColumnWidth("size", 88, 12, 88), 100);

// The docked pane slides (transform only, no size change, so nothing reflows) with an expo-out curve,
// and slides out and back in when it moves between the bottom and the right.
{
  const hook = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../hooks/use-pane-presence.ts"), "utf8");
  assert.match(hook, /PANE_EASING = "cubic-bezier\(0\.16, 1, 0\.3, 1\)"/);
  assert.match(hook, /edge === "right" \? "translateX\(100%\)" : "translateY\(100%\)"/);
  assert.doesNotMatch(hook, /\[axis\]|minHeight|minWidth/);
  assert.match(hook, /if \(edge !== shownEdge && !redocking\)/);
  assert.match(hook, /prefers-reduced-motion: reduce/);
}

console.log("ui-layout tests passed");
