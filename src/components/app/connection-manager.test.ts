import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const source = readFileSync(join(dir, "connection-manager.tsx"), "utf8");

assert.match(source, /TooltipTrigger/);
assert.match(source, /TooltipContent/);
assert.match(source, /aria-label="Connect"/);
assert.doesNotMatch(source, /HostActionBtn\s*\n\s*label="Connect"/);
assert.match(source, /label="Start daemon"/);
assert.match(source, /label="Stop daemon"/);
assert.match(source, /label="Edit host"/);
assert.match(source, /label="Remove host"/);
assert.match(source, /aria-label=\{label\}/);
assert.doesNotMatch(source, /<Button size="icon-sm"/);

assert.match(source, /const \[loaded, setLoaded\]/);
assert.match(source, /HostTableSkeleton/);
assert.match(source, /animate-pulse/);
assert.match(source, /Loading hosts/);
assert.match(source, /aria-busy=\{!loaded\}/);
assert.match(source, /No daemons yet\. Add a host to connect\./);
assert.match(source, /!loaded \? \(/);

assert.match(source, /web.edit_host/);
assert.match(source, /Edit daemon/);
assert.match(source, /openEdit/);
assert.match(source, /<Pencil \/>/);

assert.match(source, /--seeding/);
assert.match(source, /--downloading/);
assert.match(source, /isHostConnected/);
assert.match(source, /\{!connected \? \(/);
assert.match(source, /variant="destructive"/);
assert.match(source, /status\.toLowerCase\(\) === "connected"/);
assert.match(source, /onConnecting\?\.\(\)/);
assert.match(source, /web.disconnect/);
assert.match(source, /onConnectFailed\?\.\(\)/);

// Menu dialog shares the Preferences frame: title bar, scrolling body, action bar.
assert.match(source, /export function ConnectionManagerDialog/);
assert.match(source, /className=\{LARGE_DIALOG_FRAME\}/);
assert.match(source, /<DialogTitleBar>Connection Manager<\/DialogTitleBar>/);
assert.match(source, /<div className="min-h-0 flex-1 overflow-y-auto">\{hostTable\}<\/div>/);
// No box in a box: in the dialog the host table has no border of its own and runs edge to edge.
assert.match(source, /const flush = onClose != null;/);
assert.match(source, /cn\("overflow-x-auto", !flush && "rounded-lg border"\)/);
assert.match(source, /<DialogActionBar[^>]*>\s*\{addHostButton\}\s*<Button variant="outline" onClick=\{onClose\}>\s*Close/);
// Opening the dialog focuses the popup, not "Add host".
assert.match(source, /initialFocus=\{popupRef\}/);
// The full-page host picker (Deluge sign-in with no daemon) keeps its card.
assert.match(source, /<CardTitle>Connection Manager<\/CardTitle>/);
assert.doesNotMatch(source, /embedded/);
// Phones drop the Status and Version columns and show them under the host.
assert.match(source, /hidden px-3 py-2 font-medium sm:table-cell">Status/);
assert.match(source, /sm:hidden/);
// Add/edit form submits with Enter and labels its fields.
assert.match(source, /<form className="contents" onSubmit=/);
assert.match(source, /htmlFor=\{`\$\{fieldId\}-host`\}/);

const shell = readFileSync(join(dir, "torrent-shell.tsx"), "utf8");
assert.match(shell, /<ConnectionManagerDialog/);
assert.doesNotMatch(shell, /<ConnectionManager\s/);

const bars = readFileSync(join(dir, "dialog-bars.tsx"), "utf8");
// 16px above the title at every width, so the dialog's close button sits centred on it.
assert.match(bars, /shrink-0 border-b px-3 py-4 sm:px-4/);
assert.match(bars, /m-0 shrink-0 rounded-none p-3 sm:p-4/);
const prefs = readFileSync(join(dir, "preferences-dialog.tsx"), "utf8");
assert.match(prefs, /<DialogTitleBar>Preferences<\/DialogTitleBar>/);
assert.match(prefs, /<DialogActionBar>/);

console.log("connection-manager tests passed");
