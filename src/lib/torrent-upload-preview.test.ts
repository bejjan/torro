import assert from "node:assert/strict";
import { handleQbittorrentCompat } from "./qbittorrent/compat";
import { getQbittorrentDemoUpload, handleQbittorrentDemoUpload } from "./qbittorrent/demo";
import { handleTransmissionCompat } from "./transmission/compat";
import { getTransmissionDemoUpload, handleTransmissionDemoUpload } from "./transmission/demo";

// Reported: on Transmission and qBittorrent the add dialog previewed an invented tree
// (a "sample" folder and an .nfo) instead of the torrent's own files.

/** A real single-file torrent: one .mkv. */
const realTorrent = Buffer.from(
  "d8:announce17:http://t.example/4:infod6:lengthi1234567e4:name12:Episode1.mkv12:piece lengthi16384e6:pieces0:ee"
).toString("base64");

// Previewing must not reach the daemon, so a real session needs no live caller for it.
const live = (async () => {
  throw new Error("the daemon is not called for a preview");
}) as never;

const clients = [
  {
    kind: "transmission",
    upload: handleTransmissionDemoUpload,
    stored: getTransmissionDemoUpload,
    info: (path: string, demo: boolean) =>
      handleTransmissionCompat({ method: "web.get_torrent_info", params: [path], id: 1 }, { demo, cookieHeader: null, live }),
  },
  {
    kind: "qbittorrent",
    upload: handleQbittorrentDemoUpload,
    stored: getQbittorrentDemoUpload,
    info: (path: string, demo: boolean) =>
      handleQbittorrentCompat({ method: "web.get_torrent_info", params: [path], id: 1 }, { demo, cookieHeader: null, live }),
  },
] as const;

async function main() {
for (const client of clients) {
  // A real torrent: its own name and files, and its real info hash (not one made from name and size).
  const uploaded = client.upload("Episode1.mkv.torrent", 120, realTorrent, null);
  const path = uploaded.files[0]!;
  const real = await client.info(path, false);
  assert.equal(real.error, null, client.kind);
  const info = real.result as { name: string; info_hash: string; files_tree: { contents: Record<string, unknown> } };
  assert.equal(info.name, "Episode1.mkv", client.kind);
  assert.deepEqual(
    info.files_tree,
    { type: "dir", contents: { "Episode1.mkv": { type: "file", index: 0, length: 1234567, download: true } } },
    `${client.kind}: one .mkv, no sample folder or .nfo`
  );
  assert.match(info.info_hash, /^[0-9a-f]{40}$/, client.kind);
  assert.ok(path.includes(info.info_hash), `${client.kind}: the upload is filed under its real hash`);

  // An upload the server no longer has: an error, never an invented list.
  const gone = await client.info("/tmp/torro-gone.torrent", false);
  assert.equal(gone.result, null, client.kind);
  assert.match(String(gone.error?.message), /Add the file again/, client.kind);

  // The demo's placeholder uploads (no file list in them) still get the invented tree.
  const placeholder = client.upload("Demo.torrent", 0, Buffer.from("d8:announce0:e").toString("base64"), null);
  const demoTree = JSON.stringify(client.stored(placeholder.files[0]!, null)?.filesTree);
  assert.match(demoTree, /"sample"/, `${client.kind}: demo placeholder`);
}

}

main().then(
  () => console.log("torrent upload preview tests passed"),
  (err) => {
    console.error(err);
    process.exitCode = 1;
  }
);
