import assert from "node:assert/strict";
import {
  EMPTY_SEEN_INDEX,
  WatchFolderScanner,
  formatFileAge,
  seenFilesToShow,
  isTorrentFileName,
  markSeen,
  parseSeenIndex,
  reconcileScan,
  scanTorrentFiles,
  serializeSeenIndex,
  watchedFileKey,
  type DirectoryEntryLike,
  type DirectoryHandleLike,
  type FileLike,
  type SeenIndex,
} from "./scan";

/** A fake folder: entries can be added, replaced and removed between scans. */
function fakeDir(name = "Downloads") {
  const files = new Map<string, FileLike>();
  const dirs = new Set<string>();
  const vanished = new Set<string>();
  let listings = 0;
  const handle: DirectoryHandleLike = {
    kind: "directory",
    name,
    async *values() {
      listings += 1;
      for (const dir of dirs) yield { kind: "directory", name: dir } satisfies DirectoryEntryLike;
      for (const [fileName, file] of files) {
        yield {
          kind: "file",
          name: fileName,
          async getFile() {
            if (vanished.has(fileName)) throw new Error("NotFoundError");
            return file;
          },
        } satisfies DirectoryEntryLike;
      }
    },
  };
  return {
    handle,
    put(fileName: string, size = 100, lastModified = 1000) {
      files.set(fileName, { name: fileName, size, lastModified });
    },
    remove(fileName: string) {
      files.delete(fileName);
    },
    dir(dirName: string) {
      dirs.add(dirName);
    },
    vanish(fileName: string) {
      vanished.add(fileName);
    },
    get listings() {
      return listings;
    },
  };
}

// Only visible .torrent files count, whatever the case of the extension.
assert.equal(isTorrentFileName("ubuntu.torrent"), true);
assert.equal(isTorrentFileName("Ubuntu.TORRENT"), true);
assert.equal(isTorrentFileName("ubuntu.torrent.part"), false);
assert.equal(isTorrentFileName("notes.txt"), false);
assert.equal(isTorrentFileName(".hidden.torrent"), false);

// The key is name, size and modified time.
assert.notEqual(
  watchedFileKey({ name: "a.torrent", size: 1, lastModified: 1 }),
  watchedFileKey({ name: "a.torrent", size: 1, lastModified: 2 })
);

// Ages in the foldout.
assert.equal(formatFileAge(1_000_000, 1_000_000 + 20_000), "just now");
assert.equal(formatFileAge(1_000_000, 1_000_000 + 5 * 60_000), "5 min ago");
assert.equal(formatFileAge(1_000_000, 1_000_000 + 3 * 3_600_000), "3 h ago");
assert.equal(formatFileAge(2_000_000, 1_000_000), "just now", "clock skew reads as just now");

// The seen list: files that are not new, newest first, capped, with a count of the rest.
{
  const file = (name: string, lastModified: number) => ({
    key: name,
    name,
    size: 1,
    lastModified,
    handle: { kind: "file" as const, name, getFile: async () => ({ name, size: 1, lastModified }) },
  });
  const all = Array.from({ length: 14 }, (_, i) => file(`f${i}.torrent`, 100 - i));
  const fresh = [all[0]!, all[3]!];
  const { shown, hidden } = seenFilesToShow(all, fresh, 10);
  assert.equal(shown.length, 10);
  assert.ok(!shown.some((f) => f.name === "f0.torrent" || f.name === "f3.torrent"), "new files are not in the seen list");
  assert.deepEqual(shown.slice(0, 3).map((f) => f.name), ["f1.torrent", "f2.torrent", "f4.torrent"]);
  assert.equal(hidden, 2);
  assert.deepEqual(seenFilesToShow(all.slice(0, 3), [], 10), { shown: all.slice(0, 3), hidden: 0 });
}

async function main() {
  // Scanning: top level only, .torrent only, newest first, vanished files skipped.
  {
    const dir = fakeDir();
    dir.put("old.torrent", 10, 100);
    dir.put("new.torrent", 20, 300);
    dir.put("readme.txt", 5, 400);
    dir.put("gone.torrent", 5, 500);
    dir.vanish("gone.torrent");
    dir.dir("nested.torrent");
    const files = await scanTorrentFiles(dir.handle);
    assert.deepEqual(
      files.map((file) => [file.name, file.size, file.lastModified]),
      [
        ["new.torrent", 20, 300],
        ["old.torrent", 10, 100],
      ]
    );
  }

  // The first scan marks everything present as seen; later files are new.
  {
    const dir = fakeDir();
    dir.put("a.torrent");
    dir.put("b.torrent");
    const first = reconcileScan(EMPTY_SEEN_INDEX, await scanTorrentFiles(dir.handle));
    assert.deepEqual(first.fresh, []);
    assert.equal(first.index.initialized, true);
    assert.equal(first.index.keys.length, 2);

    dir.put("c.torrent", 1, 2000);
    const second = reconcileScan(first.index, await scanTorrentFiles(dir.handle));
    assert.deepEqual(second.fresh.map((file) => file.name), ["c.torrent"]);
    // New files are not seen until dismissed or added.
    assert.equal(second.index.keys.length, 2);

    // A file replaced under the same name, with a new size or time, is new again.
    dir.put("a.torrent", 999, 3000);
    const third = reconcileScan(second.index, await scanTorrentFiles(dir.handle));
    assert.deepEqual(third.fresh.map((file) => file.name), ["a.torrent", "c.torrent"]);

    // Keys of files no longer there are dropped.
    dir.remove("b.torrent");
    const fourth = reconcileScan(third.index, await scanTorrentFiles(dir.handle));
    assert.equal(fourth.index.keys.length, 0);
  }

  // An empty folder still initializes, so files added after it count as new.
  {
    const dir = fakeDir();
    const first = reconcileScan(EMPTY_SEEN_INDEX, await scanTorrentFiles(dir.handle));
    assert.equal(first.index.initialized, true);
    dir.put("first.torrent");
    const second = reconcileScan(first.index, await scanTorrentFiles(dir.handle));
    assert.deepEqual(second.fresh.map((file) => file.name), ["first.torrent"]);
  }

  // markSeen adds keys once.
  assert.deepEqual(markSeen({ initialized: true, keys: ["a"] }, ["a", "b"]).keys, ["a", "b"]);
  assert.equal(markSeen(EMPTY_SEEN_INDEX, []), EMPTY_SEEN_INDEX);

  // Parsing stored indexes is forgiving.
  assert.deepEqual(parseSeenIndex(null), EMPTY_SEEN_INDEX);
  assert.deepEqual(parseSeenIndex("not json"), EMPTY_SEEN_INDEX);
  assert.deepEqual(parseSeenIndex('{"initialized":true,"keys":["a",3]}'), { initialized: true, keys: ["a"] });
  assert.deepEqual(parseSeenIndex(serializeSeenIndex({ initialized: true, keys: ["x"] })), {
    initialized: true,
    keys: ["x"],
  });

  // The scanner: persists the index, reports new files, dismisses and marks all seen.
  {
    const dir = fakeDir();
    dir.put("already.torrent", 1, 1);
    let stored: string | null = null;
    const store = {
      load: () => parseSeenIndex(stored),
      save: (index: SeenIndex) => {
        stored = serializeSeenIndex(index);
      },
    };
    const reports: string[][] = [];
    const scanner = new WatchFolderScanner(dir.handle, store, (fresh) =>
      reports.push(fresh.map((file) => file.name))
    );
    await scanner.scan();
    // The first scan reports the folder's files, none of them new.
    assert.deepEqual(reports, [[]], "first scan reports nothing new");
    assert.deepEqual(scanner.allFiles.map((file) => file.name), ["already.torrent"]);
    assert.equal(parseSeenIndex(stored).initialized, true);

    dir.put("one.torrent", 1, 10);
    dir.put("two.torrent", 1, 20);
    await scanner.scan();
    assert.deepEqual(reports.at(-1), ["two.torrent", "one.torrent"]);
    // All files, new and seen, newest first.
    assert.deepEqual(scanner.allFiles.map((file) => file.name), ["two.torrent", "one.torrent", "already.torrent"]);

    // An unchanged folder does not report again.
    const count = reports.length;
    await scanner.scan();
    assert.equal(reports.length, count);

    scanner.dismiss([scanner.newFiles[0]!.key]);
    assert.deepEqual(reports.at(-1), ["one.torrent"]);
    await scanner.scan();
    assert.deepEqual(scanner.newFiles.map((file) => file.name), ["one.torrent"], "dismissed stays dismissed");

    scanner.markAllSeen();
    assert.deepEqual(reports.at(-1), []);
    assert.equal(scanner.allFiles.length, 3, "seen files stay in the folder's list");

    // A new scanner over the same store remembers what was seen.
    const again = new WatchFolderScanner(dir.handle, store, () => {});
    await again.scan();
    assert.equal(again.newFiles.length, 0);
    dir.put("three.torrent", 1, 30);
    await again.scan();
    assert.deepEqual(again.newFiles.map((file) => file.name), ["three.torrent"]);
  }

  // Scans never overlap: a scan asked for during one runs once, after it.
  {
    const dir = fakeDir();
    let saved = 0;
    const scanner = new WatchFolderScanner(
      dir.handle,
      { load: () => EMPTY_SEEN_INDEX, save: () => (saved += 1) },
      () => {}
    );
    const first = scanner.scan();
    void scanner.scan();
    void scanner.scan();
    await first;
    await new Promise((resolve) => setTimeout(resolve, 0));
    assert.equal(dir.listings, 2);
    assert.equal(saved, 1);
  }

  // A failing folder (permission gone, folder deleted) reports the error and keeps the list.
  {
    const errors: unknown[] = [];
    const broken: DirectoryHandleLike = {
      name: "Gone",
      async *values() {
        throw new Error("NotAllowedError");
      },
    };
    const scanner = new WatchFolderScanner(
      broken,
      { load: () => EMPTY_SEEN_INDEX, save: () => {} },
      () => {},
      (error) => errors.push(error)
    );
    assert.equal(await scanner.scan(), false);
    assert.equal(errors.length, 1);
    assert.deepEqual(scanner.newFiles, []);
  }

  // A disposed scanner neither scans nor reports.
  {
    const dir = fakeDir();
    const reports: unknown[] = [];
    const scanner = new WatchFolderScanner(dir.handle, { load: () => EMPTY_SEEN_INDEX, save: () => {} }, (fresh) =>
      reports.push(fresh)
    );
    scanner.dispose();
    await scanner.scan();
    assert.equal(dir.listings, 0);
  }
}

main().then(
  () => console.log("watch-folder scan tests passed"),
  (err) => {
    console.error(err);
    process.exitCode = 1;
  }
);
