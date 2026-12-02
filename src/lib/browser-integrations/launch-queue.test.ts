import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { magnetFromLaunch, readLaunch } from "./launch-queue";

const here = dirname(fileURLToPath(import.meta.url));
const link = "magnet:?xt=urn:btih:abcdefabcdefabcdefabcdefabcdefabcdefabcd&dn=Mint";
const target = `https://nas.example:8088/?magnet=${encodeURIComponent(link)}`;

// A launch's magnet link counts unless it is the address the page loaded with
// (a first launch navigates there, and the address bar is read instead).
assert.equal(magnetFromLaunch(target, "https://nas.example:8088/"), link);
assert.equal(magnetFromLaunch(target, target), null);
assert.equal(magnetFromLaunch("https://nas.example:8088/", ""), null);
assert.equal(magnetFromLaunch(undefined, ""), null);
assert.equal(magnetFromLaunch("not a url", ""), null);

const file = (name: string) => new File(["d4:infod4:name1:aee"], name, { type: "application/x-bittorrent" });

async function main() {
  // Opened files: only .torrent files, unreadable ones skipped.
  const launch = await readLaunch(
    {
      files: [
        { kind: "file", getFile: async () => file("ubuntu.torrent") },
        { kind: "file", getFile: async () => new File(["x"], "notes.txt") },
        { kind: "file", getFile: async () => Promise.reject(new Error("NotFoundError")) },
        { kind: "directory", getFile: async () => file("dir.torrent") },
      ],
      targetURL: "https://nas.example:8088/",
    },
    "https://nas.example:8088/"
  );
  assert.deepEqual(launch.files.map((f) => f.name), ["ubuntu.torrent"]);
  assert.deepEqual(launch.magnets, []);

  // A magnet link handed to the open window.
  const magnetLaunch = await readLaunch({ targetURL: target }, "https://nas.example:8088/");
  assert.deepEqual(magnetLaunch, { files: [], magnets: [link] });
}

// The manifest: installable, opens .torrent files and magnet links in the open window.
{
  const manifest = readFileSync(join(here, "../../app/manifest.ts"), "utf8");
  assert.match(manifest, /file_handlers: \[\{ action: "\/", accept: \{ "application\/x-bittorrent": \["\.torrent"\] \} \}\]/);
  assert.match(manifest, /protocol_handlers: \[\{ protocol: "magnet", url: "\/\?magnet=%s" \}\]/);
  assert.match(manifest, /client_mode: \["focus-existing", "auto"\]/);
  assert.match(manifest, /sizes: "512x512"/);
}

main().then(
  () => console.log("launch queue tests passed"),
  (err) => {
    console.error(err);
    process.exitCode = 1;
  }
);
