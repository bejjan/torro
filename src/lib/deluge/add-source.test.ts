import assert from "node:assert/strict";
import { ADD_SOURCE_KEY, ADD_SOURCE_LABELS, ADD_SOURCES, parseAddSource } from "./add-source";

// File is the default; only known sources are kept.
assert.equal(parseAddSource(null), "file");
assert.equal(parseAddSource(undefined), "file");
assert.equal(parseAddSource(""), "file");
assert.equal(parseAddSource("magnet"), "magnet");
assert.equal(parseAddSource("url"), "url");
assert.equal(parseAddSource("file"), "file");
assert.equal(parseAddSource("torrent"), "file");

assert.equal(ADD_SOURCE_KEY, "torro:add-source");
assert.deepEqual([...ADD_SOURCES], ["file", "magnet", "url"]);
for (const source of ADD_SOURCES) assert.match(ADD_SOURCE_LABELS[source], /…$/, "each opens a picker or prompt");

console.log("add-source tests passed");
