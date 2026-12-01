/**
 * A folder name for a torrent, read from its release name, and the path it
 * completes as the user types a download location.
 *
 *   House.of.the.Dragon.S03.1080p.AMZN.WEB-DL…-NTb.[BTN]   → House Of The Dragon
 *   Just.Play.Dead.2026.2160p.AMZN.WEB-DL…-TooDeadToCare   → Just Play Dead (2026)
 *
 * Pure: the location field (`LocationInput`) shows the completion.
 */

/** Season or episode markers: S03, S03E01, S01-S03, 3x07, Season 2. A series stops its title here. */
const TV_MARKER = /^(?:s\d{1,2}(?:e\d{1,3})*(?:-s?\d{1,2}(?:e\d{1,3})?)?|\d{1,2}x\d{2,3}|season|series|complete)$/i;

/** Release details that follow the title: resolution, source, codec. Nothing after one is title. */
const QUALITY_MARKER =
  /^(?:\d{3,4}[pi]|4k|uhd|hdr\d*\w*|dv|web(?:-?dl|-?rip)?|blu-?ray|bdrip|brrip|remux|hdtv|dvd(?:rip)?|hdrip|[hx]\.?26[45]|hevc|avc|xvid|amzn|nf|dsnp|hmax|atvp|repack|proper|extended|unrated|remastered|internal|multi)$/i;

const YEAR = /^\(?((?:19|20)\d{2})\)?$/;

/** Not allowed in a folder name on common filesystems. */
const UNSAFE = /[\\/:*?"<>|]/g;

/** `of` → `Of`; a word that already mixes case (`iCarly`, `McDonald`) is kept. */
function capitalize(word: string): string {
  if (word !== word.toLowerCase()) return word;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * The folder name a release name suggests: a series as `Title`, a film as
 * `Title (Year)`. Words are separated by dots, underscores or spaces, and each
 * lower-case one gets a capital first letter. Null when the name has no season marker
 * and no year, since there is then no telling where the title ends.
 */
export function releaseFolderName(raw: string | null | undefined): string | null {
  const name = (raw ?? "")
    .trim()
    .replace(/\.torrent$/i, "")
    // Tracker and group tags in brackets: `[BTN]`, `[SubsPlease] Show`.
    .replace(/\[[^\]]*\]/g, " ")
    .trim();
  if (!name) return null;
  const tokens = name.split(/[._\s]+/).filter(Boolean);

  const tvAt = tokens.findIndex((token) => TV_MARKER.test(token));
  const qualityAt = tokens.findIndex((token) => QUALITY_MARKER.test(token));
  const end = tvAt > 0 ? tvAt : qualityAt > 0 ? qualityAt : tokens.length;
  let title = tokens.slice(0, end);

  // The year is the last one before the end, never the first word:
  // 2001.A.Space.Odyssey.1968 and Blade.Runner.2049.2017 keep their numbers.
  let year: string | null = null;
  for (let i = title.length - 1; i > 0; i--) {
    const match = YEAR.exec(title[i]!);
    if (match) {
      year = match[1]!;
      title = title.slice(0, i);
      break;
    }
  }
  if (tvAt <= 0 && !year) return null;

  const words = title
    .map((word) => word.replace(UNSAFE, "").replace(/^-+|-+$/g, ""))
    .filter(Boolean)
    .map(capitalize);
  if (!words.length) return null;
  const folder = words.join(" ");
  return year ? `${folder} (${year})` : folder;
}

/**
 * The full path `folder` completes `typed` to, or null. The text after the last
 * separator is matched, ignoring case, against the start of `folder`; what comes
 * before it (`/film/`, `/tv/`) is kept as typed. Nothing is offered until a
 * folder is typed, or once the name is typed out in full.
 */
export function releaseFolderCompletion(typed: string, folder: string | null | undefined): string | null {
  if (!folder) return null;
  const cut = Math.max(typed.lastIndexOf("/"), typed.lastIndexOf("\\"));
  if (cut < 0) return null;
  const partial = typed.slice(cut + 1);
  if (partial.length >= folder.length) return null;
  if (!folder.toLowerCase().startsWith(partial.toLowerCase())) return null;
  return typed.slice(0, cut + 1) + folder;
}

/** The folder every one of `names` suggests, or null when any differs or suggests nothing. */
export function sharedReleaseFolder(names: readonly (string | null | undefined)[]): string | null {
  const folders = new Set(names.map(releaseFolderName));
  if (folders.size !== 1) return null;
  return [...folders][0] ?? null;
}

/** The location list with the completion first, and not repeated if it was used before. */
export function withReleaseFolder(paths: readonly string[], completion: string | null): string[] {
  if (!completion) return [...paths];
  return [completion, ...paths.filter((path) => path !== completion)];
}
