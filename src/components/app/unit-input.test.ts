import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const read = (name: string) => readFileSync(join(dir, name), "utf8");
const input = read("unit-input.tsx");

// The unit is inside the field, shown once there is a value, with room kept for it.
assert.match(input, /const shown = Boolean\(unit && value\.trim\(\)\);/);
assert.match(input, /pointer-events-none absolute inset-y-0 right-2\.5/);
assert.match(input, /paddingRight: `calc\(\$\{unit\.length\}ch \+ 1rem\)`/);
assert.match(input, /\[&::-webkit-inner-spin-button\]:appearance-none/);

// Every field with a unit uses it: the inspector, all clients' preferences, and the add dialog.
assert.match(read("torrent-options-form.tsx"), /<UnitInput\s+id=\{id\}\s+unit=\{suffix\}/);
const prefs = read("pref-ui.tsx");
assert.match(prefs, /<UnitInput\s+type="number"\s+unit=\{suffix\}/);
assert.doesNotMatch(prefs, /\{suffix \? <span/);
const add = read("add-torrent-dialog.tsx");
assert.equal(add.match(/unit="KiB\/s"/g)?.length, 2);
assert.doesNotMatch(add, /KiB\/s, −1 unlimited/);

console.log("unit-input tests passed");
