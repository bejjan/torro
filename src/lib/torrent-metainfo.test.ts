import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { parseTorrentMetainfo } from "./torrent-metainfo";

/** Minimal bencoder for building test torrents. */
function be(value: unknown): string {
  if (typeof value === "number") return `i${value}e`;
  if (typeof value === "string") return `${Buffer.byteLength(value)}:${value}`;
  if (Array.isArray(value)) return `l${value.map(be).join("")}e`;
  const dict = value as Record<string, unknown>;
  return `d${Object.keys(dict)
    .sort()
    .map((key) => be(key) + be(dict[key]))
    .join("")}e`;
}
const sha1 = (text: string) => createHash("sha1").update(Buffer.from(text)).digest("hex");
const torrent = (info: Record<string, unknown>) => {
  const infoText = be(info);
  return { bytes: Buffer.from(`d8:announce17:http://t.example/${"4:info"}${infoText}e`), infoText };
};

// Single file: one .mkv, no folder of its own (the reported case).
{
  const { bytes, infoText } = torrent({
    length: 1234567,
    name: "House.of.the.Dragon.S03E01.1080p.mkv",
    "piece length": 16384,
    pieces: "",
  });
  const parsed = parseTorrentMetainfo(bytes)!;
  assert.equal(parsed.name, "House.of.the.Dragon.S03E01.1080p.mkv");
  assert.equal(parsed.infoHash, sha1(infoText), "hash of the info dictionary's exact bytes");
  assert.equal(parsed.size, 1234567);
  assert.deepEqual(parsed.filesTree, {
    type: "dir",
    contents: {
      "House.of.the.Dragon.S03E01.1080p.mkv": { type: "file", index: 0, length: 1234567, download: true },
    },
  });
}

// Several files: nested folders, sizes summed, indexes in the torrent's order, padding skipped.
{
  const { bytes } = torrent({
    name: "Season 3",
    "piece length": 16384,
    pieces: "",
    files: [
      { length: 100, path: ["E01.mkv"] },
      { length: 5, path: [".pad", "5"], attr: "p" },
      { length: 20, path: ["Subs", "E01.srt"] },
      { length: 30, path: ["Subs", "E01.en.srt"] },
    ],
  });
  const parsed = parseTorrentMetainfo(bytes)!;
  assert.equal(parsed.name, "Season 3");
  assert.equal(parsed.size, 150);
  const top = parsed.filesTree.contents["Season 3"];
  assert.equal(top?.type, "dir");
  if (top?.type !== "dir") throw new Error("expected a folder");
  assert.equal(top.length, 150);
  assert.deepEqual(Object.keys(top.contents), ["E01.mkv", "Subs"], "no padding file");
  assert.deepEqual(top.contents["E01.mkv"], { type: "file", index: 0, length: 100, download: true });
  const subs = top.contents.Subs;
  assert.equal(subs?.type, "dir");
  if (subs?.type !== "dir") throw new Error("expected a folder");
  assert.equal(subs.length, 50);
  assert.deepEqual(subs.contents["E01.srt"], { type: "file", index: 2, length: 20, download: true });
  assert.deepEqual(subs.contents["E01.en.srt"], { type: "file", index: 3, length: 30, download: true });
}

// UTF-8 names, and the .utf-8 variants some clients write take precedence.
{
  const { bytes } = torrent({
    name: "Mästarnas mästare",
    "name.utf-8": "Mästarnas mästare S01",
    "piece length": 16384,
    pieces: "",
    files: [{ length: 1, path: ["avsnitt 1.mkv"], "path.utf-8": ["Avsnitt 1.mkv"] }],
  });
  const parsed = parseTorrentMetainfo(bytes)!;
  assert.equal(parsed.name, "Mästarnas mästare S01");
  const top = parsed.filesTree.contents["Mästarnas mästare S01"];
  assert.ok(top?.type === "dir" && "Avsnitt 1.mkv" in top.contents);
}

// Not a torrent: null, never an invented tree.
assert.equal(parseTorrentMetainfo(Buffer.from("d8:announce0:e")), null, "no info dictionary");
assert.equal(parseTorrentMetainfo(Buffer.from("not bencode")), null);
assert.equal(parseTorrentMetainfo(Buffer.from("d4:infod4:name1:xe")), null, "truncated");
assert.equal(parseTorrentMetainfo(Buffer.from(be({ info: { name: "x", "piece length": 1, pieces: "" } }))), null, "no files");
assert.equal(parseTorrentMetainfo(new Uint8Array()), null);

console.log("torrent-metainfo tests passed");
