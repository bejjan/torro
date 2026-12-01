import { createHash } from "node:crypto";
import type { TorrentInfoDir, TorrentInfoFile, TorrentInfoNode } from "@/lib/deluge/files-tree";

/**
 * Reads an uploaded .torrent file: its name, its info hash and its real file list,
 * in the `web.get_torrent_info` filetree=2 shape the add dialog previews. Server only
 * (node:crypto). Used for Transmission and qBittorrent, which do not read the file
 * for us the way deluge-web does.
 */

type BValue = number | Uint8Array | BValue[] | BDict;
interface BDict {
  [key: string]: BValue;
}

class BencodeError extends Error {}

/** A bencode decoder that records where the top-level `info` dictionary sits, for the info hash. */
function decode(bytes: Uint8Array): { value: BValue; infoSpan: [number, number] | null } {
  let at = 0;
  let infoSpan: [number, number] | null = null;
  const text = (start: number, end: number) => new TextDecoder().decode(bytes.subarray(start, end));

  function readInt(end: number): number {
    const value = Number(text(at, end));
    if (!Number.isFinite(value)) throw new BencodeError("bad integer");
    at = end + 1;
    return value;
  }

  function readValue(depth: number): BValue {
    if (depth > 64) throw new BencodeError("too deep");
    const c = bytes[at];
    if (c === undefined) throw new BencodeError("truncated");
    if (c === 0x69 /* i */) {
      at += 1;
      const end = bytes.indexOf(0x65 /* e */, at);
      if (end < 0) throw new BencodeError("truncated integer");
      return readInt(end);
    }
    if (c === 0x6c /* l */) {
      at += 1;
      const list: BValue[] = [];
      while (bytes[at] !== 0x65) list.push(readValue(depth + 1));
      at += 1;
      return list;
    }
    if (c === 0x64 /* d */) {
      at += 1;
      const dict: BDict = {};
      while (bytes[at] !== 0x65) {
        const key = readValue(depth + 1);
        if (!(key instanceof Uint8Array)) throw new BencodeError("dictionary key is not a string");
        const name = new TextDecoder().decode(key);
        const start = at;
        dict[name] = readValue(depth + 1);
        if (depth === 0 && name === "info") infoSpan = [start, at];
      }
      at += 1;
      return dict;
    }
    if (c >= 0x30 && c <= 0x39) {
      const colon = bytes.indexOf(0x3a /* : */, at);
      if (colon < 0) throw new BencodeError("truncated string length");
      const length = Number(text(at, colon));
      if (!Number.isInteger(length) || length < 0 || colon + 1 + length > bytes.length) {
        throw new BencodeError("bad string length");
      }
      at = colon + 1 + length;
      return bytes.subarray(colon + 1, at);
    }
    throw new BencodeError(`unexpected byte ${c}`);
  }

  const value = readValue(0);
  return { value, infoSpan };
}

function isDict(value: BValue | undefined): value is BDict {
  return typeof value === "object" && value !== null && !(value instanceof Uint8Array) && !Array.isArray(value);
}

function utf8(value: BValue | undefined): string | null {
  return value instanceof Uint8Array ? new TextDecoder().decode(value) : null;
}

/** Path parts of a file entry, preferring the UTF-8 variant some clients write. */
function pathParts(entry: BDict): string[] | null {
  const raw = entry["path.utf-8"] ?? entry.path;
  if (!Array.isArray(raw)) return null;
  const parts = raw.map((part) => utf8(part));
  if (parts.some((part) => part == null || part === "")) return null;
  return parts as string[];
}

export type TorrentMetainfo = {
  name: string;
  /** Hex SHA-1 of the bencoded info dictionary (BitTorrent v1). */
  infoHash: string;
  /** Rooted like deluge-web's: a dir whose single child is the torrent's name. */
  filesTree: TorrentInfoDir;
  size: number;
};

/** The torrent described by `bytes`, or null when they are not a usable .torrent file. */
export function parseTorrentMetainfo(bytes: Uint8Array): TorrentMetainfo | null {
  let decoded: ReturnType<typeof decode>;
  try {
    decoded = decode(bytes);
  } catch {
    return null;
  }
  const root = decoded.value;
  if (!isDict(root) || !decoded.infoSpan) return null;
  const info = root.info;
  if (!isDict(info)) return null;
  const name = utf8(info["name.utf-8"] ?? info.name);
  if (!name) return null;
  const infoHash = createHash("sha1")
    .update(bytes.subarray(decoded.infoSpan[0], decoded.infoSpan[1]))
    .digest("hex");

  // Single file: the name is the file.
  if (typeof info.length === "number") {
    const file: TorrentInfoFile = { type: "file", index: 0, length: info.length, download: true };
    return { name, infoHash, size: info.length, filesTree: { type: "dir", contents: { [name]: file } } };
  }

  // Several files under a folder named `name`; indexes follow the torrent's own order.
  if (!Array.isArray(info.files)) return null;
  const top: TorrentInfoDir = { type: "dir", contents: {}, length: 0 };
  let size = 0;
  for (const [index, entry] of info.files.entries()) {
    if (!isDict(entry) || typeof entry.length !== "number") return null;
    const parts = pathParts(entry);
    if (!parts) return null;
    // BEP 47 padding files are not real files.
    if (utf8(entry.attr)?.includes("p")) continue;
    let dir = top;
    dir.length = (dir.length ?? 0) + entry.length;
    for (const part of parts.slice(0, -1)) {
      const existing = dir.contents[part];
      const next: TorrentInfoDir =
        existing && existing.type === "dir" ? existing : { type: "dir", contents: {}, length: 0 };
      dir.contents[part] = next;
      next.length = (next.length ?? 0) + entry.length;
      dir = next;
    }
    const leaf: TorrentInfoNode = { type: "file", index, length: entry.length, download: true };
    dir.contents[parts[parts.length - 1]!] = leaf;
    size += entry.length;
  }
  return { name, infoHash, size, filesTree: { type: "dir", contents: { [name]: top } } };
}
