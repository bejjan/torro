import { readLocalStorage, storageKey, writeLocalStorage } from "@/lib/storage";

/** Where a torrent comes from: a .torrent file, a magnet link, or a URL to a .torrent. */
export type AddSource = "file" | "magnet" | "url";

export const ADD_SOURCES: readonly AddSource[] = ["file", "magnet", "url"];

/** The add button's default source: what its main part and the add shortcut do. */
export const ADD_SOURCE_KEY = storageKey("add-source");

/** The sidebar button's label for each source. They open a picker or a prompt, so each ends in an ellipsis. */
export const ADD_SOURCE_LABELS: Record<AddSource, string> = {
  file: "Add file…",
  magnet: "Add magnet…",
  url: "Add from URL…",
};

/** The source menu's items. */
export const ADD_SOURCE_MENU_LABELS: Record<AddSource, string> = {
  file: "File…",
  magnet: "Magnet link…",
  url: "URL…",
};

/** A stored source, falling back to File for anything unknown. */
export function parseAddSource(raw: string | null | undefined): AddSource {
  return raw === "magnet" || raw === "url" ? raw : "file";
}

export function readAddSource(): AddSource {
  return parseAddSource(readLocalStorage(ADD_SOURCE_KEY));
}

export function writeAddSource(source: AddSource): void {
  writeLocalStorage(ADD_SOURCE_KEY, source);
}
