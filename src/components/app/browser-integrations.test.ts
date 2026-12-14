import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(join(here, name), "utf8");

// The watched folder's row sits above the add rows in the sidebar.
{
  const sidebar = read("app-sidebar.tsx");
  assert.match(sidebar, /\{watchFolder\}\s*\{addActions\}/);
}

// The shell provides the watcher, passes files and magnets in through the Add dialog,
// and holds the one-time offer back on a visit that started from a magnet link.
{
  const shell = read("torrent-shell.tsx");
  assert.match(shell, /<WatchFolderProvider>/);
  assert.match(shell, /sourcesRef=\{addSourcesRef\}/);
  assert.match(shell, /watchFolder=\{<WatchFolderButton onAddFiles=\{addWatchedFiles\} \/>\}/);
  assert.match(shell, /\{mobile \? null : <WatchFolderButton variant="toolbar" onAddFiles=\{addWatchedFiles\} \/>\}/);
  assert.match(shell, /const link = takePendingMagnet\(\);\s*if \(link\) addSourcesRef\.current\?\.addMagnets\(link\);/);
  assert.match(shell, /<BrowserIntegrationsDialog ready=\{firstUpdateDone && !openedWithMagnet\} \/>/);
}

// The magnet link is taken from the address bar by the app root, not the sign-in screen.
{
  assert.match(read("torro-app.tsx"), /stashMagnetFromLocation\(\);[\s\S]*?startLaunchQueue\(\);\s*void advance\(\);/);
  assert.doesNotMatch(read("login-screen.tsx"), /magnet/i);
}

// The Add dialog exposes its file and magnet paths; a magnet is queued, never added.
{
  const add = read("add-torrent-dialog.tsx");
  assert.match(add, /sourcesRef\.current = \{\s*addFiles,\s*addMagnets:/);
}

// Every client's Settings has torro's own page (not a section of Interface), hidden where it has nothing to show.
for (const file of ["preferences-dialog.tsx", "transmission-preferences.tsx", "qbittorrent-preferences.tsx"]) {
  const source = read(file);
  assert.match(source, /<TorroPrefPage \/>/, file);
  assert.match(source, /const torroPage = useTorroPrefPageAvailable\(\);/, file);
  assert.doesNotMatch(source, /<BrowserIntegrationsSettings \/>/, file);
}
assert.match(read("pref-nav-icon.tsx"), /if \(pageId === "torro"\) return <TorroNavIcon \/>;/);

// Folder permission is asked for only from a click, never on load.
{
  const watch = read("watch-folder.tsx");
  assert.doesNotMatch(watch, /requestPermission/);
  assert.equal((watch.match(/resumeWatchPermission\(/g) ?? []).length, 1);
  assert.match(watch, /const resume = useCallback\(async \(\) => \{[\s\S]*?await resumeWatchPermission\(handle,/);
  const resume = readFileSync(join(process.cwd(), "src/lib/watch-folder/resume.ts"), "utf8");
  assert.equal((resume.match(/\.requestPermission\?\.\(/g) ?? []).length, 1);
  // A read that fails while watching never leaves the folder looking watched.
  assert.match(watch, /setPermission\(state === "granted" \? "prompt" : state\)/);
  // Choosing the folder again opens the picker in it.
  assert.match(watch, /startIn: handle \?\? "downloads"/);
  // Lost access is asked for again on the first click that opens no picker, once per loss, never after a "no".
  assert.match(watch, /const askOnClick = Boolean\(handle\) && enabled && permission === "prompt";/);
  assert.match(watch, /askOnFirstFreeClick\(\{\s*target: document,\s*pickerOpens: \(\) => pickerOpensRef\.current,/);
  assert.match(watch, /if \(!picker\) return false;\s*pickerOpensRef\.current \+= 1;/);
  assert.match(watch, /if \(!handle\) return;\s*askedRef\.current = true;/);
}

// The foldout's files can be ticked, one by one or a whole group, and added together.
{
  const watch = read("watch-folder.tsx");
  assert.match(watch, /const selected = listed\.filter\(\(key\) => ticked\.has\(key\)\);/);
  assert.match(watch, /<Button size="sm" onClick=\{\(\) => onAdd\(selected\)\}>\s*Add \{selected\.length\}…/);
  assert.match(watch, /indeterminate=\{count > 0 && count < keys\.length\}/);
  assert.match(watch, /aria-label=\{`Select \$\{file\.name\}`\}/);
  // A row's own Add… button and checkbox don't also toggle the row.
  assert.equal((watch.match(/event\.stopPropagation\(\);?/g) ?? []).length >= 2, true);
}

// The wizard: one step per supported feature, art for each, and Settings can reopen it.
{
  const wizard = read("browser-integrations.tsx");
  assert.match(wizard, /if \(offerApp\) steps\.push\("app"\);\s*if \(watch\.supported\) steps\.push\("folder"\);/);
  assert.match(wizard, /const offerApp = app\.supported && !app\.asApp;/);
  assert.match(wizard, /step === "app" \? <AppArt \/> : <FolderArt \/>/);
  assert.match(wizard, /onClick=\{showBrowserSetup\}/);
  // The browser-tab magnet registration is gone; the installed app handles magnet links.
  assert.doesNotMatch(wizard, /registerMagnetHandler|registerProtocolHandler/);
}

// The art moves only without reduced motion.
assert.match(read("browser-integrations-art.module.css"), /@media \(prefers-reduced-motion: reduce\)/);

console.log("browser integrations wiring tests passed");
