import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const details = readFileSync(join(dir, "torrent-details.tsx"), "utf8");
const tree = readFileSync(join(dir, "torrent-file-tree.tsx"), "utf8");
const icons = readFileSync(join(dir, "file-tree-icons.tsx"), "utf8");

assert.match(details, /from "@\/components\/app\/torrent-file-tree"/);
assert.match(details, /key=\{torrentId\}/);
assert.match(details, /<FileTree/);
assert.doesNotMatch(details, /function FileTree/);

assert.match(details, /InspectorStatusBar/);
assert.match(details, /aria-label="Close inspector"/);
assert.match(details, /aria-label="More actions"/);
assert.match(details, /paused=\{torrentIsPaused\(detail\?\.state\)\}/);
assert.match(details, /currentTab === "files"/);
assert.match(details, /filesInFlight\.current !== torrentId/);
assert.match(details, /refreshFiles/);
assert.match(details, /Loading files…/);
assert.match(details, /currentTab === "peers"/);
assert.match(details, /currentTab === "trackers"/);
assert.doesNotMatch(details, /web\.get_torrent_status",\s*\n?\s*\[torrentId, \[\]\]/);
assert.match(details, /paused \?/);
assert.match(details, /core\.pause_torrent/);
assert.match(details, /core\.resume_torrent/);
assert.match(details, /core\.queue_top/);
assert.match(details, /core\.force_recheck/);
// The header carries one labelled Pause/Resume button; everything else is in
// the "More actions" menu, in the row context menu's order, Remove last.
{
  const start = details.indexOf("function InspectorActions");
  const end = details.indexOf("\nfunction ", start + 1);
  const actions = details.slice(start, end);
  assert.match(actions, /<Pause data-icon="inline-start" \/>\s+Pause/);
  assert.match(actions, /<Play data-icon="inline-start" \/>\s+Resume/);
  assert.match(actions, /<DropdownMenuSubTrigger>\s+<ListOrdered \/> Queue/);
  assert.match(actions, /<FolderInput \/> Move storage…/);
  assert.match(actions, /<RefreshCw \/> Force recheck/);
  assert.match(actions, /<DropdownMenuItem variant="destructive" onClick=\{\(\) => onRemove\?\.\(ids\)\}>\s+<Trash2 \/> Remove\.\.\./);
  const order = [
    "core.queue_top",
    "core.queue_up",
    "core.queue_down",
    "core.queue_bottom",
    "onMove?.(ids)",
    "core.force_recheck",
    "<DropdownMenuSeparator />",
    "onRemove?.(ids)",
  ].map((needle) => actions.indexOf(needle));
  assert.ok(
    order.every((at, i) => at > 0 && (i === 0 || at > order[i - 1])),
    "menu follows the row context menu order and Remove is last"
  );
  assert.doesNotMatch(actions, /Tooltip/);
}
assert.match(details, /function InspectorTabs/);
assert.match(details, /function InspectorActions/);
assert.doesNotMatch(details, /function InspectorActionBar/);
assert.match(details, /<InspectorTabs dense=\{variant !== "dialog"\} \/>/);
assert.match(details, /actions=\{/);
assert.doesNotMatch(details, /function InspectorTab\b/);
assert.doesNotMatch(details, /<Activity \/>/);
assert.doesNotMatch(details, /<FolderTree \/>/);
assert.doesNotMatch(details, /<Users \/>/);
assert.doesNotMatch(details, /<Settings2 \/>/);
assert.doesNotMatch(details, /<Radio \/>/);
assert.doesNotMatch(details, /flex-col gap-1\.5 rounded-xl/);
assert.doesNotMatch(details, /text-\[11px\] font-medium leading-none/);
assert.match(details, /bg-background/);
assert.match(details, /size="icon-xs"/);
assert.match(details, /size="icon-sm"/);
assert.doesNotMatch(details, /size="icon"(?!-)/);
assert.doesNotMatch(details, /TooltipContent/);
assert.match(details, /variant === "dialog" \? "p-4" : "p-3"/);
{
  // The actions sit in the title row of the dialog; the tab strip holds tabs only.
  const start = details.indexOf("function InspectorStatusBar");
  const end = details.indexOf("\nfunction ", start + 1);
  const headerFn = details.slice(start, end);
  assert.doesNotMatch(headerFn, /StateBadge/);
  assert.doesNotMatch(headerFn, /bg-muted\/50/);
  assert.match(headerFn, /bg-background/);
  assert.match(headerFn, /title=\{name\}/);
  assert.match(headerFn, /\{actions\}/);
  assert.ok(
    headerFn.indexOf("title={name}") < headerFn.indexOf("{actions}") &&
      headerFn.indexOf("{actions}") < headerFn.indexOf('aria-label="Close inspector"'),
    "title, then actions, then Close"
  );
  // Narrow containers wrap the actions under the name.
  assert.match(headerFn, /order-3 flex min-w-0 basis-full/);
  assert.match(headerFn, /@min-\[36rem\]:order-2 @min-\[36rem\]:basis-auto/);
}
{
  const start = details.indexOf("function InspectorTabs");
  const end = details.indexOf("\nfunction ", start + 1);
  const tabsFn = details.slice(start, end);
  assert.doesNotMatch(tabsFn, /\{actions\}/);
  assert.doesNotMatch(tabsFn, /<Button/);
  assert.match(tabsFn, /<TabsList variant="line" className="h-8 w-max justify-start gap-4 p-0">/);
  assert.match(tabsFn, /overflow-x-auto overscroll-x-contain border-b bg-background/);
  assert.match(tabsFn, /dense \? "px-2" : "px-3"/);
}
// Only the dialog gets actions; the docked pane relies on the toolbar and row menu.
assert.match(details, /variant === "dialog" \? \(\s+<InspectorStatusBar[\s\S]*?<InspectorActions/);
{
  const start = details.indexOf("function DetailsHeader");
  const end = details.indexOf("\nfunction ", start + 1);
  assert.doesNotMatch(details.slice(start, end), /InspectorActions/);
}
assert.match(details, /DetailsHeader/);
assert.match(details, /DetailsDockControl/);
assert.match(details, /Display at bottom/);
assert.match(details, /Display on the right/);
assert.match(details, /aria-label="Details layout"/);
assert.match(details, /aria-label="Close details"/);
assert.match(details, /MoreHorizontal/);
assert.match(details, /PanelBottom/);
assert.match(details, /PanelRight/);
assert.match(details, /DropdownMenuRadioGroup/);
assert.match(details, /ContextMenuRadioGroup/);
assert.match(details, /min-w-56/);
assert.match(details, /variant === "dialog"/);
assert.doesNotMatch(details, /line-clamp-2 min-w-0 break-all font-mono/);
assert.match(details, /overlayTorrentStatus/);
assert.match(details, /normalizeTorrentStatus/);
assert.match(details, /setDetail\(normalizeTorrentStatus\(status\)\)/);
assert.doesNotMatch(details, /dangerouslySetInnerHTML/);
assert.match(details, /TabsTrigger value="status"/);
assert.match(details, /TabsTrigger value="files"/);
assert.match(details, /TabsTrigger value="peers"/);
assert.match(details, /TabsTrigger value="options"/);
assert.match(details, /TabsTrigger value="trackers"/);
// Underlined tabs with instant state changes (no hover or selection fade).
assert.match(details, /INSPECTOR_TAB_CLASS/);
assert.doesNotMatch(details, /QUICK_INSPECT_TAB_CLASS/);
{
  const tabClass = details.match(/const INSPECTOR_TAB_CLASS =\s+"([^"]+)"/)?.[1] ?? "";
  assert.match(tabClass, /rounded-none border-0/);
  assert.match(tabClass, /text-\[13px\] text-muted-foreground/);
  assert.match(tabClass, /transition-none after:transition-none/);
  assert.match(tabClass, /hover:text-foreground/);
  assert.match(tabClass, /data-active:text-foreground/);
  assert.match(tabClass, /group-data-horizontal\/tabs:after:bottom-0/);
  assert.doesNotMatch(tabClass, /after:hidden/);
  assert.doesNotMatch(tabClass, /bg-muted/);
}
assert.match(details, /const INSPECTOR_BUTTON_CLASS = "transition-none"/);
assert.doesNotMatch(details, /hover:text-foreground\/80/);
assert.doesNotMatch(details, /justify-start gap-2 rounded-none/);
assert.match(details, /overflow-hidden px-2 py-1/);
assert.doesNotMatch(details, /overflow-hidden border-b px-2 py-1/);
assert.doesNotMatch(details, /data-active:font-semibold/);
assert.doesNotMatch(details, /data-active:border-border/);
assert.doesNotMatch(details, /after:h-0\.5 after:bg-foreground/);
assert.doesNotMatch(details, /min-w-full justify-start/);
assert.doesNotMatch(details, /overflow-x-auto border-b px-2 pt-1/);
assert.match(details, /@container flex h-full min-h-0 min-w-0/);
assert.doesNotMatch(details, /border-b bg-background px-3/);
assert.doesNotMatch(details, /flex min-w-0 items-center gap-2 border-b bg-background pl-1\.5 pr-3/);
assert.match(details, /overflow-x-auto overscroll-x-contain/);
assert.doesNotMatch(details, /@min-\[480px\]:grid-cols-2/);
assert.doesNotMatch(details, /items-baseline justify-between/);
assert.doesNotMatch(details, /min-w-0 text-right tabular/);
assert.doesNotMatch(details, /grid-cols-\[auto_minmax\(0,1fr\)\]/);
// Status: a narrow fixed label column instead of 38% of the pane.
assert.match(details, /grid min-w-0 grid-cols-\[6\.5rem_minmax\(0,1fr\)\] gap-x-3/);
assert.doesNotMatch(details, /grid-cols-\[38%_1fr\]/);
assert.doesNotMatch(details, /grid min-w-0 grid-cols-2 gap-x-3/);
assert.match(details, /min-w-0 text-left tabular/);
assert.match(details, /min-w-0 truncate text-left text-muted-foreground/);
assert.match(details, /text-sm @min-\[36rem\]:text-\[15px\]/);
assert.doesNotMatch(details, /@min-\[36rem\]:text-base/);
assert.match(details, /large=\{variant === "dialog"\}/);
assert.doesNotMatch(details, /border-b pb-1 font-semibold/);
assert.match(details, /font-semibold text-foreground/);
assert.match(details, /grid min-w-0 divide-y/);
assert.match(details, /py-4 last:pb-0/);
// Summary first: state badge, a thin progress track (gone once complete), then
// speeds only while data moves. The name is the inspector title, not a row.
assert.match(details, /<StatusProgress torrent=\{torrent\} complete=\{complete\}/);
assert.match(details, /complete \? null : \(\s*<div\s+role="progressbar"/);
assert.match(details, /h-1 min-w-8 flex-1 overflow-hidden rounded-full bg-muted/);
assert.doesNotMatch(details, /h-1\.5 min-w-0 overflow-hidden rounded-full/);
assert.match(details, /\{moving \? \(\s*<StatusRow\s+label="Speed"/);
assert.match(details, /label="Transferred"/);
assert.doesNotMatch(details, /label="Name"/);
assert.doesNotMatch(details, /label="Download speed"/);
assert.doesNotMatch(details, /title="Transfer"/);
assert.doesNotMatch(details, /title="State"/);
assert.match(details, /title="Swarm"/);
assert.match(details, /title="Times"/);
assert.match(details, /title="Paths"/);
assert.match(details, /title="Info"/);
assert.doesNotMatch(details, /@min-\[360px\]:grid-cols-2/);
assert.doesNotMatch(details, /@min-\[640px\]:grid-cols-3/);
// Peers: one table at every width (no card list in narrow panes); the client
// column only appears when there is room for it.
assert.doesNotMatch(details, /@min-\[520px\]:hidden/);
assert.doesNotMatch(details, /rounded-md border border-border bg-muted\/40 px-2\.5/);
assert.match(details, /<PeerCountry country=\{p\.country\} flagOnly \/>/);
assert.match(details, /hidden w-\[34%\] pr-2 @min-\[30rem\]:table-cell/);
assert.match(details, /title=\{p\.client \? `\$\{p\.ip\} · \$\{p\.client\}` : p\.ip\}/);
assert.match(details, /min-w-0 truncate py-1 pr-2 font-mono text-xs" title=\{t\.url\}/);
assert.doesNotMatch(details, /hash=\{torrentId\}/);
assert.doesNotMatch(details, /sm:grid-cols-2 lg:grid-cols-3/);

const options = readFileSync(join(dir, "torrent-options-form.tsx"), "utf8");
// Options: plain headed groups like Status (no boxes), two columns when wide.
assert.match(options, /grid min-w-0 grid-cols-1 gap-x-8 @min-\[40rem\]:grid-cols-2/);
assert.doesNotMatch(options, /@min-\[440px\]:grid-cols-2/);
assert.doesNotMatch(options, /rounded-md border border-border bg-muted/);
assert.match(options, /border-t py-4 first:border-t-0 first:pt-0/);
assert.doesNotMatch(options, /@min-\[40rem\]:grid-cols-4/);
assert.doesNotMatch(options, /grid-cols-4/);
assert.match(options, /col-span-full/);
assert.doesNotMatch(options, /@min-\[440px\]:col-span-2/);
assert.match(options, /min-w-0 w-full font-mono/);
assert.match(options, /grid min-h-7 min-w-0 grid-cols-\[7\.5rem_minmax\(0,1fr\)\]/);
assert.match(options, /block min-w-0 truncate text-sm font-normal text-muted-foreground/);
assert.doesNotMatch(options, /grid-cols-\[minmax\(0,1fr\)_auto\]/);
// Empty means unlimited for all four limits; the unit sits inside the field.
assert.match(options, /optionLimitInput\(torrent\.max_download_speed\)/);
assert.match(options, /optionLimitInput\(torrent\.max_upload_speed\)/);
assert.doesNotMatch(options, /String\(torrent\.max_(download|upload)_speed\)/);
// Units sit inside the field through the shared UnitInput, as in Preferences and the add dialog.
assert.match(options, /<UnitInput\s+id=\{id\}\s+unit=\{suffix\}/);
assert.doesNotMatch(options, /w-10 shrink-0 text-xs text-muted-foreground/);
assert.match(options, /optionLimitInput\(torrent\.max_connections\)/);
assert.match(options, /optionLimitInput\(torrent\.max_upload_slots\)/);
assert.match(options, /placeholder=\{unlimited \? "Unlimited" : undefined\}/);
assert.equal((options.match(/ unlimited \/>/g) ?? []).length, 4, "all four limits read Unlimited when empty");
assert.match(details, /key=\{`\$\{torrentId\}:\$\{typeof detail\.max_connections === "number"/);
assert.doesNotMatch(options, /String\(torrent\.max_connections\)/);
assert.doesNotMatch(options, /String\(torrent\.max_upload_slots\)/);
assert.doesNotMatch(options, /md:grid-cols-2/);

assert.match(tree, /from "@\/components\/app\/file-tree-icons"/);
assert.match(tree, /FileKindIcon/);
assert.match(tree, /FolderTreeIcon/);
assert.match(tree, /from "lucide-react"/);
assert.match(tree, /ChevronDown/);
assert.match(tree, /ChevronRight/);
assert.match(tree, /defaultFolderExpanded\(depth, huge\)/);
assert.match(tree, /isHugeFileTree\(node\)/);
assert.match(tree, /aria-expanded=\{open\}/);
assert.doesNotMatch(tree, /inline-block size-6 shrink-0/);
assert.match(tree, /showChildren/);
assert.match(tree, /useVirtualizer/);
assert.match(tree, /leavesOnly && entries.length > 80/);
assert.doesNotMatch(tree, /: "hidden"/);
assert.match(tree, /min-w-0 truncate/);
assert.doesNotMatch(tree, /@min-\[420px\]:w-36/);
assert.doesNotMatch(tree, /FILE_PRIORITY_CLASS/);
assert.match(tree, /@min-\[420px\]:hidden/);
assert.match(tree, /FilePrioritySelect/);
assert.match(tree, /core\.set_torrent_file_priorities/);
assert.match(tree, /canonicalizeFilePriority/);
assert.doesNotMatch(tree, /core\.set_file_priorities/);

assert.match(icons, /from "lucide-react"/);
assert.match(icons, /Captions/);
assert.match(icons, /Disc3/);
assert.match(icons, /FileArchive/);
assert.match(icons, /FileImage/);
assert.match(icons, /FileMusic/);
assert.match(icons, /Film/);
assert.match(icons, /FolderOpen/);
assert.match(icons, /\bFolder\b/);
assert.match(icons, /size-3\.5 shrink-0 text-muted-foreground/);
assert.match(icons, /fileIconKind\(name\)/);
assert.match(icons, /video: Film/);
assert.match(icons, /audio: FileMusic/);
assert.match(icons, /image: FileImage/);
assert.match(icons, /archive: FileArchive/);
assert.match(icons, /subtitle: Captions/);
assert.match(icons, /disk: Disc3/);
assert.match(icons, /file: File/);

console.log("torrent-details files tree tests passed");
