import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));

const brand = readFileSync(join(dir, "brand.tsx"), "utf8");
assert.match(brand, /min-w-0 truncate font-heading/);
assert.match(brand, /wordmarkClassName/);
assert.match(brand, /\/logo\.svg/);
assert.match(brand, />\s*torro\s*</);
assert.doesNotMatch(brand, /from "lucide-react"/);
assert.doesNotMatch(brand, /<button/);
assert.doesNotMatch(brand, /onClick/);
assert.doesNotMatch(brand, /About Nova/);

const shell = readFileSync(join(dir, "torrent-shell.tsx"), "utf8");
assert.match(shell, /AboutDialog/);
assert.match(shell, /setAboutOpen\(true\)/);
assert.match(shell, /<Info \/> About torro/);
assert.doesNotMatch(shell, /About Nova/);
assert.doesNotMatch(shell, /About torro…/);
const aboutItem = shell.indexOf("<Info /> About torro");
const prefsItem = shell.indexOf("<Settings /> Preferences…");
assert.ok(aboutItem > 0 && aboutItem < prefsItem, "About torro is the first hamburger item");
assert.match(shell.slice(aboutItem, prefsItem), /<DropdownMenuSeparator \/>/);
assert.match(
  shell,
  /<Brand\s+className="min-w-0 shrink"\s+markClassName="size-6"\s+wordmarkClassName="hidden sm:inline"\s*\/>/
);
assert.match(shell, /core\.get_enabled_plugins/);

const dialog = readFileSync(join(dir, "about-dialog.tsx"), "utf8");
assert.match(dialog, /ABOUT_TAGLINE/);
assert.match(dialog, /loadAboutInfo\(rpc\)/);
assert.match(dialog, /ABOUT_LICENSE/);
// Rows and the project link follow the connected client, not always Deluge.
assert.match(dialog, /aboutVersionRows\(kind, info\)/);
assert.match(dialog, /ABOUT_CLIENT_LINKS\[kind\]/);
assert.match(dialog, /ABOUT_NOT_CONNECTED/);
// Links never break mid-label.
assert.match(dialog, /\[&_a\]:whitespace-nowrap/);
// The corner X closes it; no inset footer band with a second Close button.
assert.doesNotMatch(dialog, /DialogFooter/);
assert.doesNotMatch(dialog, /showCloseButton/);
// Open with focus on the dialog, not the first link.
assert.match(dialog, /initialFocus=\{popupRef\}/);
assert.doesNotMatch(dialog, /About Nova/);
assert.doesNotMatch(dialog, /lorem/i);

console.log("about-dialog tests passed");
