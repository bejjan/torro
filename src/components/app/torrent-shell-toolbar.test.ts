import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const shell = readFileSync(join(dir, "torrent-shell.tsx"), "utf8");
const table = readFileSync(join(dir, "torrent-table.tsx"), "utf8");
const brand = readFileSync(join(dir, "brand.tsx"), "utf8");
const login = readFileSync(join(dir, "login-screen.tsx"), "utf8");
const loginArt = readFileSync(join(dir, "login-art.tsx"), "utf8");
const loginArtCss = readFileSync(join(dir, "login-art.module.css"), "utf8");

const header = shell.slice(
  shell.indexOf("<header"),
  shell.indexOf("{error ?")
);
const dialogs = readFileSync(join(dir, "add-torrent-dialog.tsx"), "utf8");
const addTrigger = dialogs.slice(
  dialogs.indexOf("<PopoverTrigger"),
  dialogs.indexOf("</PopoverTrigger>")
);

assert.doesNotMatch(shell, /const toolbar =/);
assert.doesNotMatch(header, /flex-wrap/);
assert.match(header, /flex min-h-10 min-w-0 shrink-0 items-center/);
assert.match(header, /wordmarkClassName="hidden sm:inline"/);
assert.match(header, /w-\[min\(20rem,30vw\)\] xl:w-\[min\(24rem,36vw\)\] max-sm:hidden/);
assert.match(header, /sm:grid-cols-\[minmax\(0,1fr\)_auto_minmax\(0,1fr\)\]/);
assert.match(header, /aria-label="Search torrents"/);
assert.match(header, /sm:hidden/);
assert.match(header, /Close search/);
// The top bar is for phones, and for a desktop with the sidebar turned off.
assert.match(shell, /const topBar = mobile \|\| sidebarInset === 0;/);
assert.match(shell, /\{topBar \? \(\s*<header/);
// Add torrent and the activity monitor are built once and placed in the top bar or the sidebar.
assert.equal([...shell.matchAll(/<AddTorrentDialog/g)].length, 1, "one AddTorrentDialog element");
assert.match(header, /\{addTorrent\("toolbar"\)\}/);
assert.match(header, /<SessionMonitor/);
assert.match(shell, /isSessionMonitorChipVisible/);
assert.ok(
  header.lastIndexOf("<SearchField") < header.lastIndexOf("<SessionMonitor"),
  "centered search sits left of the stats chip"
);
assert.ok(
  header.lastIndexOf("<SearchField") < header.lastIndexOf('addTorrent("toolbar")'),
  "Add torrent sits after search"
);
assert.ok(
  header.lastIndexOf("<SessionMonitor") < header.lastIndexOf('addTorrent("toolbar")'),
  "stats chip sits in the right cluster with Add torrent"
);
assert.ok(
  header.lastIndexOf('aria-label="Search torrents"') < header.lastIndexOf('addTorrent("toolbar")'),
  "Add torrent sits after the mobile search icon"
);

// Desktop: everything lives in the sidebar.
const sidebarShell = shell.slice(shell.indexOf("<AppSidebar"), shell.indexOf("</AppSidebar>"));
assert.match(sidebarShell, /addActions=\{addTorrent\("sidebar"\)\}/);
assert.match(sidebarShell, /<SearchField/);
// The activity monitor is an open panel at the foot, as tall as its top edge is dragged.
assert.match(sidebarShell, /<ActivityPanel\s+height=\{activityHeight\}/);
assert.match(sidebarShell, /onResizeActivity=\{resizeActivity\}/);
assert.match(shell, /clampActivityPanelHeight\(height - dy, sidebarHeight\)/);
assert.match(shell, /saveActivityPanelHeight\(next\)/);
assert.match(shell, /setActivityHeight\(loadActivityPanelHeight\(\)\)/);
assert.match(sidebarShell, /onPreferences=\{\(\) => setPrefsOpen\(true\)\}/);
assert.match(sidebarShell, /onSignOut=\{\(\) => void logout\(\)\}/);
assert.match(sidebarShell, /<FilterSidebar/);
const appSidebar = readFileSync(join(dir, "app-sidebar.tsx"), "utf8");
// The logo is the menu: About, Connection Manager, Theme, Sign out. Preferences is a button.
assert.match(appSidebar, /aria-label="torro menu"/);
assert.match(appSidebar, /<Brand /);
assert.match(appSidebar, /About torro/);
assert.match(appSidebar, /Connection Manager…/);
assert.match(appSidebar, /<ThemeMenuSub \/>/);
assert.doesNotMatch(appSidebar, /<DropdownMenuItem[^>]*>\s*<Settings/);
assert.match(appSidebar, /<DropdownMenuItem[^>]*onClick=\{onSignOut\}>\s*<LogOut \/> Sign out/);
assert.ok(appSidebar.indexOf("<ThemeMenuSub />") < appSidebar.lastIndexOf("Sign out"), "Sign out ends the menu");
// A list of actions like Claude's: Search (the field while in use), the add rows, Preferences.
assert.match(appSidebar, /<nav aria-label="Actions"/);
const nav = appSidebar.slice(appSidebar.indexOf("<nav"), appSidebar.indexOf("</nav>"));
assert.ok(nav.indexOf("{searchOpen ?") < nav.indexOf("{addActions}"), "Search leads the list");
assert.ok(nav.indexOf("{addActions}") < nav.indexOf('label="Settings…"'), "Settings ends the list");
// One add button, named by its chosen source (File by default), with that source's icon.
// Rows that open a dialog end in an ellipsis.
assert.match(dialogs, /const \[defaultSource, setDefaultSource\] = useState<AddSource>\(readAddSource\);/);
assert.match(dialogs, /icon=\{ADD_SOURCE_ICONS\[defaultSource\]\}\s+label=\{sidebarLabel\}/);
assert.match(nav, /\{searchOpen \? \(/);
assert.match(nav, /aria-label="Close search"/);
assert.match(appSidebar, /hint=\{searchHint\}/);
assert.match(sidebarShell, /searchHint=\{shortcutHints\.search\}/);
assert.match(shell, /shortcutHint=\{shortcutHints\.add\}/);
// File, magnet and URL share that button: a chevron at its right end picks the source,
// which runs and becomes the default. No separate magnet and URL rows.
assert.match(dialogs, /aria-label="Choose how to add a torrent"/);
assert.match(dialogs, /<AddSourceMenuItems current=\{source\} onPick=\{onPick\} \/>/);
assert.match(dialogs, /function chooseSource\(source: AddSource\) \{\s*setDefaultSource\(source\);\s*writeAddSource\(source\);/);
assert.match(dialogs, /function pickDefaultAdd\(\) \{\s*runSource\(defaultSource\);/);
assert.doesNotMatch(dialogs, /label="Add magnet…"/);
assert.doesNotMatch(dialogs, /label="Add from URL…"/);
const navItem = readFileSync(join(dir, "sidebar-nav-item.tsx"), "utf8");
assert.match(navItem, /export const SIDEBAR_NAV_ITEM_CLASS/);
assert.match(navItem, /export function SidebarNavItem/);
assert.match(appSidebar, /<DragResizeHandle variant="row" ariaLabel="Resize activity monitor"/);
assert.ok(appSidebar.indexOf("{children}") < appSidebar.indexOf("{activity}"), "activity sits at the foot");
// The sidebar variants open to the right of the sidebar.
assert.match(dialogs, /side=\{sidebar \? "right" : undefined\}/);

assert.match(dialogs, /<DropdownMenu open=\{sourceMenuOpen\}/);
assert.match(dialogs, /<DropdownMenuTrigger/);
assert.match(addTrigger, /<Plus \/>/);
assert.match(addTrigger, /\{label\}/);
assert.match(addTrigger, /hidden xl:inline/);
assert.match(addTrigger, /title=\{label\}/);
assert.match(addTrigger, /aria-label=\{label\}/);
assert.doesNotMatch(addTrigger, />Add</);
assert.doesNotMatch(addTrigger, /max-\[20rem\]/);
assert.doesNotMatch(addTrigger, /Add torrent…/);
assert.doesNotMatch(addTrigger, /variant=/);
assert.doesNotMatch(addTrigger, /size=/);
assert.doesNotMatch(addTrigger, /disabled/);
assert.match(shell, /cn\("h-8 min-w-0 pl-7", inputClassName\)/);
assert.match(dialogs, /h-8 min-w-0 shrink-0 px-2 xl:shrink xl:px-2.5/);
assert.ok(
  shell.includes('"h-8 min-w-0 pl-7"') &&
    dialogs.includes("h-8 min-w-0 shrink-0 px-2 xl:shrink xl:px-2.5"),
  "Search input and Add torrent share h-8"
);

assert.doesNotMatch(header, /Queue top/);
assert.doesNotMatch(header, /Queue up/);
assert.doesNotMatch(header, /Queue down/);
assert.doesNotMatch(header, /Queue bottom/);
assert.doesNotMatch(header, /Move storage/);
assert.doesNotMatch(header, /Force recheck/);
assert.doesNotMatch(header, /label="Pause"/);
assert.doesNotMatch(header, /label="Resume"/);
assert.doesNotMatch(header, /label="Remove"/);
assert.doesNotMatch(header, /className="md:hidden"/);
assert.doesNotMatch(header, /className="lg:hidden"/);
assert.doesNotMatch(header, /hidden md:inline-flex/);
assert.doesNotMatch(header, /hidden lg:inline-flex/);

assert.match(header, /Settings…/);
assert.match(header, /Connection Manager…/);
assert.doesNotMatch(header, /Open hosts page/);
assert.match(shell, /onConnecting=\{beginHostSwitch\}/);
assert.match(shell, /onConnected=\{finishHostSwitch\}/);
assert.match(shell, /onConnectFailed=\{abortHostSwitch\}/);
assert.match(shell, /resetNotifyCompleteMemory/);
assert.match(shell, /switchingHosts/);
assert.match(header, /aria-label="Menu"/);
assert.ok(
  header.indexOf('aria-label="Menu"') < header.indexOf("<Brand"),
  "hamburger sits left of the logo"
);
assert.match(header, /ThemeMenuSub/);
assert.match(header, /About torro/);
assert.doesNotMatch(header, /About Nova/);
assert.doesNotMatch(header, /About torro…/);
assert.ok(
  header.indexOf("About torro") < header.indexOf("Settings…"),
  "About torro sits above Settings in the hamburger"
);
assert.doesNotMatch(header, /More actions/);
assert.doesNotMatch(header, /ThemeToggle/);

assert.match(table, /Open inspector\.\.\./);
assert.match(table, /<AppWindow \/> Open inspector\.\.\./);
assert.ok(
  table.indexOf("Open inspector...") < table.indexOf("<Pause /> Pause"),
  "Open inspector sits at the top of the torrent context menu"
);
assert.match(table, /handlersRef.current.openDetails\(id\)/);
assert.match(table, /onDoubleClick=\{\(\) => handlersRef.current.openDetails\(id\)\}/);
assert.match(table, /Open inspector\.\.\./);
assert.match(table, /<AppWindow \/> Open inspector\.\.\./);
assert.ok(
  table.indexOf("Open inspector...") < table.indexOf("<Pause /> Pause"),
  "Open inspector sits at the top of the torrent context menu"
);
assert.match(table, /torrentIsPaused\(torrent\.state\) \?/);
assert.match(table, /<Pause \/> Pause/);
assert.match(table, /<Play \/> Resume/);
assert.match(table, /variant="destructive"/);
assert.match(table, /<Trash2 \/> Remove\.\.\./);
assert.match(table, /<ListOrdered \/> Queue/);
assert.match(table, /<ChevronsUp \/> Top/);
assert.match(table, /<ArrowUp \/> Up/);
assert.match(table, /<ArrowDown \/> Down/);
assert.match(table, /<ChevronsDown \/> Bottom/);
assert.match(table, /<Gauge \/> Limits/);
assert.match(table, /mark=\{customLimits\.any \? <CustomLimitMark \/> : undefined\}/);
assert.match(table, /custom=\{customLimits\.downloadSpeed\}/);
assert.match(table, /custom=\{customLimits\.uploadSpeed\}/);
assert.match(table, /custom=\{customLimits\.connections\}/);
assert.match(table, /custom=\{customLimits\.uploadSlots\}/);
assert.match(table, /mark=\{custom \? <CustomLimitMark \/> : undefined\}/);
assert.match(table, /size-1\.5 shrink-0 rounded-full bg-primary/);
assert.match(table, /title="Custom"/);
assert.match(table, /torrentLimitCustomMarks/);
assert.match(table, /contextLimitTorrents\(id, torrent, selectedIds, torrentById\)/);
assert.match(table, /D\/L Speed Limit/);
assert.match(table, /U\/L Speed Limit/);
assert.match(table, /Connection Limit/);
assert.match(table, /Upload Slot Limit/);
assert.match(table, /limitCaps\.connections/);
assert.match(table, /limitCaps\.uploadSlots/);
assert.match(table, /torrentLimitMenuCaps/);
assert.match(table, /handlersRef\.current\.setOptions/);
assert.match(table, /clientKind=\{caps\.kind\}|clientKind=\{clientKind\}/);
assert.match(shell, /clientKind=\{caps\.kind\}/);
assert.match(shell, /core\.set_torrent_options/);
assert.match(table, /<FolderInput \/> Move storage…/);
assert.match(table, /<RefreshCw \/> Force recheck/);
assert.ok(
  table.indexOf("<ListOrdered /> Queue") < table.indexOf("<Gauge /> Limits"),
  "Queue submenu sits above Limits"
);
assert.ok(
  table.indexOf("<ListOrdered /> Queue") < table.indexOf("Remove..."),
  "Remove sits at the bottom of the torrent context menu"
);
assert.ok(
  table.lastIndexOf("<ContextMenuSeparator />") < table.lastIndexOf("<Trash2 /> Remove..."),
  "Remove is in its own section after the last separator"
);

// No bottom status bar. Its rates, connections and DHT are in the activity monitor, free
// space and the external IP joined it, and the torrent count sits under the search field
// (and under the title of the phone's filter sheet).
assert.doesNotMatch(shell, /<footer/);
// Only while searching or with a selection; the filters already show the totals.
assert.match(shell, /search\.trim\(\) \? `\$\{torrents\.length\.toLocaleString\(\)\} match/);
assert.match(shell, /selectedIds\.length \? `\$\{selectedIds\.length\.toLocaleString\(\)\} selected` : null/);
// The line keeps its height when empty, so the sidebar does not jump as it shows and hides.
// Shown as a snackbar at the bottom of the list, not in the sidebar or the phone sheet.
assert.match(shell, /\{table\}\s*\{listSummary\}/);
assert.match(shell, /role="status"\s+aria-live="polite"\s+data-slot="list-summary"\s+className="pointer-events-none absolute bottom-4/);
assert.match(shell, /\{listSummaryText \? \(\s*<span className="rounded-full popup-glass bg-popover/);
assert.doesNotMatch(sidebarShell, /listSummary/);
assert.doesNotMatch(shell, /<SheetTitle>Filters<\/SheetTitle>\s*\{listSummary\}/);
const monitor = readFileSync(join(dir, "session-monitor.tsx"), "utf8");
assert.match(monitor, /function HostStatRows/);
assert.match(monitor, /label="Free space"/);
assert.match(monitor, /label="External IP"/);
assert.match(monitor, /\{layout\.host \? <HostStatRows stats=\{stats\} \/> : null\}/);
// The split button's divider is its left edge only, not an outline around the arrow.
assert.match(dialogs, /rounded-l-none border-transparent border-l-primary-foreground\/25/);

assert.match(shell, /show_session_speed|isWebSessionSpeedVisible|showSessionSpeed/);
assert.match(shell, /w-\[min\(18rem,100%\)\]/);
assert.match(shell, /data-torrent-search/);
assert.match(shell, /decideTorrentSearchFindAction/);
assert.match(shell, /decideAddTorrentShortcutAction/);
assert.match(shell, /isMacPlatform\(navigator\.userAgent\)/);
assert.match(shell, /setSearchExpanded\(true\)/);
assert.match(shell, /torrentSearchShortcutTitle/);
assert.match(shell, /torrentSearchPlaceholder/);
assert.match(shell, /addTorrentShortcutTitle/);
assert.match(shell, /DEFAULT_TORRENT_SEARCH_PLACEHOLDER/);
assert.match(shell, /DEFAULT_ADD_TORRENT_LABEL/);
assert.match(shell, /setSearchPlaceholder\(torrentSearchPlaceholder/);
assert.match(shell, /setAddTorrentLabel\(addTorrentShortcutTitle/);
assert.match(shell, /placeholder=\{placeholder\}/);
assert.match(shell, /focusVisibleTorrentSearch/);
assert.match(shell, /pickDefaultAddRef\.current\?\.\(\)/);
assert.match(shell, /sourceMenuOpen=\{addMenuOpen\}/);
assert.match(shell, /onSourceMenuOpenChange=\{setAddMenuOpen\}/);
assert.doesNotMatch(shell, /setAddOpen\(true\)/);
assert.match(shell, /onAdded=\{\(\) => \{/);
assert.match(shell, /selectSidebarState\(prev, FILTER_DOWNLOADING\)/);
assert.match(shell, /void poll\(\);/);
assert.doesNotMatch(shell, /placeholder="Search torrents"/);
assert.doesNotMatch(shell, /⌥⌘N|Ctrl\+Alt\+N|⌘⇧N|Ctrl\+Shift\+N/);
assert.match(
  table,
  /if \(loading && !hasUi\)/,
  "table first-paint is loading with no UI yet"
);
assert.match(
  shell,
  /const sidebarLoading = loading && !ui/,
  "sidebar loading matches the table first-paint window"
);
assert.equal(
  [...shell.matchAll(/loading=\{sidebarLoading\}/g)].length,
  2,
  "desktop sidebar and mobile filter sheet share the same loading flag"
);

assert.match(brand, /wordmarkClassName/);
assert.match(brand, /aria-label="torro"/);
assert.match(brand, /fill="currentColor"/);
assert.match(brand, /shrink-0/);
assert.match(brand, /\/logo\.svg/);
assert.doesNotMatch(brand, /bg-primary text-primary-foreground/);
assert.doesNotMatch(brand, /text-primary/);

assert.doesNotMatch(login, /Connect torro/);
assert.match(login, /minmax\(0,1fr\)/);
assert.match(login, /min-w-0 max-w-\[25rem\]/);
assert.match(login, /px-5 py-5 sm:px-8/);
// Large screens split: the illustration on the left, the form first in the DOM and on small screens.
assert.match(login, /lg:grid-cols-\[minmax\(0,1fr\)_minmax\(0,1fr\)\]/);
assert.match(login, /<main[\s\S]*<\/main>\s*<aside className="relative hidden[^"]*lg:order-first lg:block/);
assert.match(login, /<LoginArt \/>/);
assert.match(loginArt, /aria-hidden="true"/);
// Reduced motion is ignored for now, behind one switch that restores it.
assert.match(loginArt, /const HONOR_REDUCED_MOTION = false;/);
assert.match(loginArt, /if \(HONOR_REDUCED_MOTION && reduce\.matches\)/);
// Drawn on canvases from one animation loop, which stops on unmount and when hidden below lg.
assert.match(loginArt, /<canvas ref=\{grid\}/);
assert.match(loginArt, /cancelAnimationFrame\(frame\);\s*sizeObserver\.disconnect\(\);/);
assert.match(loginArt, /width === 0 \|\| height === 0/);
// The slideshow: torro, then each client.
assert.match(loginArt, /"\/logo\.svg",\s*"\/clients\/deluge\.png",\s*TRANSMISSION,\s*"\/clients\/qbittorrent\.png",/);
assert.match(loginArtCss, /:global\(\.dark\) \.root/);
assert.match(login, /aria-label=\{label\}/);
assert.match(login, /label="Client"/);
assert.match(login, /role="radiogroup"/);
assert.match(login, /role="radio"/);
assert.doesNotMatch(login, /RadioGroupItem/);
assert.doesNotMatch(login, /sr-only/);
assert.match(login, /<Brand markClassName="size-8"[^>]*\/>[\s\S]*<ThemeToggle \/>[\s\S]*<h1 /);
assert.doesNotMatch(login, /<Card /);
assert.match(login, /public\/clients\/deluge\.png/);
assert.match(login, /public\/clients\/transmission\.png/);
assert.match(login, /public\/clients\/qbittorrent\.png/);
assert.doesNotMatch(login, /icon: "\/clients\//);
assert.match(login, /Web URL/);
assert.doesNotMatch(login, /Deluge Web URL|Transmission RPC URL|qBittorrent Web URL/);
assert.doesNotMatch(login, /Deluge Web password/);
assert.match(login, />Password</);
assert.match(login, /name="password"/);
assert.match(login, /autoComplete="current-password"/);
assert.match(login, /name="username"/);
// The hidden Deluge username must be empty, or password managers hide entries saved without a user name.
assert.doesNotMatch(login, /defaultValue="deluge"/);
assert.match(login, /autoComplete="username"/);
assert.match(login, /new FormData/);
assert.doesNotMatch(login, /value=\{password\}/);
// Demo sign-in must not reuse a password typed on the connect form.
assert.match(login, /passwordValue: "deluge"/);
assert.doesNotMatch(login, /password \|\| "deluge"/);
// Switching client must not pull focus out of the picker into the password field.
assert.match(login, /autoFocus=\{autoFocus\}/);
assert.match(login, /setFocusPassword\(false\)/);
assert.match(login, /querySelectorAll<HTMLElement>\('\[role="radio"\]'\)\[next\]\?\.focus\(\)/);
assert.match(login, /Demo mode/);
// Demo sign-in marks the session so a saved server URL is not contacted.
assert.match(login, /persistAdmin\(opts\.adminNext\);[\s\S]{0,120}setStoredDemoSession\(opts\.demo\);/);
assert.match(login, /flex gap-2\.5[\s\S]*Demo mode[\s\S]*Sign in/);
assert.doesNotMatch(login, /flex gap-2\.5[\s\S]*Sign in[\s\S]*Demo mode/);
assert.doesNotMatch(login, /Try demo/);
assert.match(login, /h-10 min-w-0 flex-1/);
assert.match(login, /Sample library/);
assert.match(login, /Load test/);
assert.match(login, /Torrent count/);
assert.match(login, /setStoredAdminDemo/);
assert.match(login, /stripExplicitPort/);
assert.match(login, /submitFormOnInputEnter/);
assert.match(login, /type="submit"/);
assert.doesNotMatch(login, /Admin: synthetic session/);

assert.match(shell, /isSessionExpiredMessage/);
assert.match(shell, /auth\.check_session/);
assert.match(shell, /visibilitychange/);
assert.match(shell, /onLogoutRef\.current\(\)/);
assert.match(shell, /GRID_POLL_MS = 2000/);
assert.match(shell, /pollInFlight/);
assert.match(shell, /uiRevision/);
assert.match(shell, /uiRevision: uiRevision.current/);

console.log("torrent-shell toolbar breakpoint tests passed");
