"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { File as FileIcon, Folder, FolderInput, Pencil } from "lucide-react";
import { toast } from "sonner";
import { SIDEBAR_NAV_ITEM_CLASS, SidebarNavItemContent } from "@/components/app/sidebar-nav-item";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import {
  WATCH_FOLDER_SEEN_KEY,
  readWatchFolderEnabled,
  writeWatchFolderEnabled,
} from "@/lib/browser-integrations/prefs";
import { browserEnv, supportsWatchFolder } from "@/lib/browser-integrations/support";
import { formatBytes } from "@/lib/deluge/format";
import { readLocalStorage, removeLocalStorage, writeLocalStorage } from "@/lib/storage";
import {
  clearWatchFolderHandle,
  loadWatchFolderHandle,
  saveWatchFolderHandle,
  type WatchDirectoryHandle,
} from "@/lib/watch-folder/handle-store";
import { askOnFirstFreeClick } from "@/lib/watch-folder/ask-on-click";
import { resumeFailureHint, resumeWatchPermission } from "@/lib/watch-folder/resume";
import {
  EMPTY_SEEN_INDEX,
  WATCH_OBSERVED_POLL_MS,
  WATCH_POLL_MS,
  WatchFolderScanner,
  formatFileAge,
  parseSeenIndex,
  seenFilesToShow,
  serializeSeenIndex,
  type WatchedFile,
} from "@/lib/watch-folder/scan";
import { cn } from "@/lib/utils";

/**
 * - `unsupported`: no folder picker here, or a phone; nothing about the feature shows.
 * - `loading`: reading the saved folder.
 * - `none`: no folder chosen. `off`: a folder, but watching is turned off.
 * - `needs-permission`: the browser wants a click before torro may read the folder again.
 * - `error`: the folder could not be read (deleted, moved).
 */
export type WatchFolderStatus =
  | "unsupported"
  | "loading"
  | "none"
  | "off"
  | "needs-permission"
  | "watching"
  | "error";

export type WatchFolderApi = {
  supported: boolean;
  status: WatchFolderStatus;
  folderName: string | null;
  enabled: boolean;
  newFiles: readonly WatchedFile<File>[];
  /** Every .torrent file in the folder, new and seen, newest first. */
  allFiles: readonly WatchedFile<File>[];
  error: string | null;
  /** Open the folder picker. Resolves false when the user cancels. Call from a click. */
  chooseFolder: () => Promise<boolean>;
  /** Ask the browser to let torro read the folder again. Call from a click. */
  resume: () => Promise<void>;
  /** Forget the folder and what was seen in it. */
  forget: () => Promise<void>;
  setEnabled: (enabled: boolean) => void;
  dismiss: (keys: readonly string[]) => void;
  markAllSeen: () => void;
  /** Read files from the folder and mark them seen, for the Add dialog. */
  takeFiles: (keys: readonly string[]) => Promise<File[]>;
};

type DirectoryPicker = (options?: {
  id?: string;
  mode?: "read" | "readwrite";
  /** A well-known folder ("downloads") or a handle, to open the picker there. */
  startIn?: string | WatchDirectoryHandle;
}) => Promise<WatchDirectoryHandle>;

/** One toast for resuming, so a slow answer's hint and the outcome replace each other. */
const RESUME_TOAST_ID = "watch-folder-resume";

type FolderObserver = { observe(handle: unknown): Promise<void>; disconnect(): void };
type FolderObserverCtor = new (callback: () => void) => FolderObserver;

const UNSUPPORTED: WatchFolderApi = {
  supported: false,
  status: "unsupported",
  folderName: null,
  enabled: false,
  newFiles: [],
  allFiles: [],
  error: null,
  chooseFolder: async () => false,
  resume: async () => {},
  forget: async () => {},
  setEnabled: () => {},
  dismiss: () => {},
  markAllSeen: () => {},
  takeFiles: async () => [],
};

const WatchFolderContext = createContext<WatchFolderApi>(UNSUPPORTED);

export function useWatchFolder(): WatchFolderApi {
  return useContext(WatchFolderContext);
}

const seenStore = {
  load: () => parseSeenIndex(readLocalStorage(WATCH_FOLDER_SEEN_KEY)),
  save: (index: Parameters<typeof serializeSeenIndex>[0]) =>
    writeLocalStorage(WATCH_FOLDER_SEEN_KEY, serializeSeenIndex(index)),
};

function errorName(error: unknown): string {
  return error && typeof error === "object" && "name" in error ? String(error.name) : "";
}

async function readPermission(handle: WatchDirectoryHandle): Promise<PermissionState> {
  try {
    return (await handle.queryPermission?.({ mode: "read" })) ?? "granted";
  } catch {
    return "prompt";
  }
}

/**
 * Watches one folder for new `.torrent` files while the tab is visible, where
 * the browser has a folder picker. Scans every few seconds, or when a folder
 * observer reports a change where the browser has one.
 */
export function WatchFolderProvider({ children }: { children: ReactNode }) {
  const [supported] = useState(() => supportsWatchFolder(browserEnv()));
  const [loaded, setLoaded] = useState(false);
  const [handle, setHandle] = useState<WatchDirectoryHandle | null>(null);
  const [permission, setPermission] = useState<PermissionState | null>(null);
  const [enabled, setEnabledState] = useState(() => readWatchFolderEnabled());
  const [newFiles, setNewFiles] = useState<readonly WatchedFile<File>[]>([]);
  const [allFiles, setAllFiles] = useState<readonly WatchedFile<File>[]>([]);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<WatchFolderScanner<File> | null>(null);
  /** Folder pickers opened so far: a click that opened one does not also ask for access. */
  const pickerOpensRef = useRef(0);
  /**
   * Access was asked for since it last worked, by a click on Resume or the first
   * click anywhere: one ask per loss, so a refusal is not repeated on every click.
   */
  const askedRef = useRef(false);

  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    void (async () => {
      const saved = await loadWatchFolderHandle();
      const state = saved ? await readPermission(saved) : null;
      if (cancelled) return;
      setHandle(saved);
      setPermission(state);
      setLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [supported]);

  const watching = Boolean(handle) && enabled && permission === "granted";

  useEffect(() => {
    if (!handle || !watching) return;
    const scanner = new WatchFolderScanner<File>(
      handle,
      seenStore,
      (fresh, all) => {
        setNewFiles(fresh);
        setAllFiles(all);
      },
      (scanError) => {
        const name = errorName(scanError);
        if (name === "NotAllowedError" || name === "SecurityError") {
          // The read just failed, so a browser still claiming "granted" is wrong:
          // show Resume watching rather than keep failing in silence.
          void readPermission(handle).then((state) => setPermission(state === "granted" ? "prompt" : state));
          return;
        }
        setError(
          name === "NotFoundError"
            ? `“${handle.name}” can’t be found. It may have been moved or deleted.`
            : `“${handle.name}” can’t be read.`
        );
      }
    );
    scannerRef.current = scanner;
    setNewFiles(scanner.newFiles);
    setAllFiles(scanner.allFiles);
    setError(null);

    const visible = () => document.visibilityState === "visible";
    const scan = () => {
      if (visible()) void scanner.scan().then((ok) => {
          if (ok) setError(null);
        });
    };

    let observer: FolderObserver | null = null;
    const Observer = (window as unknown as { FileSystemObserver?: FolderObserverCtor }).FileSystemObserver;
    if (typeof Observer === "function") {
      try {
        observer = new Observer(scan);
        observer.observe(handle).catch(() => {
          observer?.disconnect();
          observer = null;
        });
      } catch {
        observer = null;
      }
    }
    scan();
    const timer = window.setInterval(scan, observer ? WATCH_OBSERVED_POLL_MS : WATCH_POLL_MS);
    document.addEventListener("visibilitychange", scan);
    return () => {
      scanner.dispose();
      if (scannerRef.current === scanner) scannerRef.current = null;
      observer?.disconnect();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", scan);
    };
  }, [handle, watching]);

  const chooseFolder = useCallback(async () => {
    const picker = (window as unknown as { showDirectoryPicker?: DirectoryPicker }).showDirectoryPicker;
    if (!picker) return false;
    pickerOpensRef.current += 1;
    let picked: WatchDirectoryHandle;
    try {
      // Choosing the same folder again (to allow reading it) starts in it.
      picked = await picker({ id: "torro-watch-folder", mode: "read", startIn: handle ?? "downloads" });
    } catch (pickError) {
      if (errorName(pickError) !== "AbortError") toast.error("Could not open that folder");
      return false;
    }
    // A new folder starts over: what is in it now is not new. The same folder
    // picked again (to allow reading it) keeps what was already seen.
    const same = handle ? await picked.isSameEntry?.(handle).catch(() => false) : false;
    scannerRef.current?.dispose();
    scannerRef.current = null;
    if (!same) writeLocalStorage(WATCH_FOLDER_SEEN_KEY, serializeSeenIndex(EMPTY_SEEN_INDEX));
    if (!(await saveWatchFolderHandle(picked))) {
      toast.message("torro will watch this folder until the tab is closed", {
        description: "This browser would not let torro remember it.",
      });
    }
    toast.dismiss(RESUME_TOAST_ID);
    askedRef.current = false;
    writeWatchFolderEnabled(true);
    setEnabledState(true);
    setNewFiles([]);
    setAllFiles([]);
    setError(null);
    setPermission("granted");
    setHandle(picked);
    setLoaded(true);
    return true;
  }, [handle]);

  /**
   * Ask the browser to let torro read the folder again, and prove it by reading
   * the folder. Whatever happens, say so: when it does not work, or the browser
   * takes long enough that its prompt may never have shown, the toast offers
   * choosing the folder again, which always allows it.
   */
  const resume = useCallback(async () => {
    if (!handle) return;
    askedRef.current = true;
    const offerChoose = (description: string) =>
      toast.message(`torro can’t read “${handle.name}” yet`, {
        id: RESUME_TOAST_ID,
        description,
        duration: 15_000,
        action: { label: "Choose folder…", onClick: () => void chooseFolder() },
      });
    const { outcome, error: failure } = await resumeWatchPermission(handle, {
      onSlow: () => offerChoose(resumeFailureHint("slow")),
    });
    if (outcome === "granted") {
      askedRef.current = false;
      toast.dismiss(RESUME_TOAST_ID);
      setError(null);
      setPermission("granted");
      return;
    }
    if (failure) console.warn("torro: could not resume reading the watched folder", failure);
    setPermission(outcome === "denied" ? "denied" : "prompt");
    offerChoose(resumeFailureHint(outcome));
  }, [handle, chooseFolder]);

  // When access was lost (after a restart, say), the first click anywhere asks
  // for it again, so "Resume watching" is rarely needed. Not after the browser
  // was told no: that answer stands until Resume or choosing the folder again.
  const resumeRef = useRef(resume);
  useEffect(() => {
    resumeRef.current = resume;
  }, [resume]);
  const askOnClick = Boolean(handle) && enabled && permission === "prompt";
  useEffect(() => {
    if (!askOnClick) return;
    return askOnFirstFreeClick({
      target: document,
      pickerOpens: () => pickerOpensRef.current,
      ask: () => {
        if (!askedRef.current) void resumeRef.current();
      },
    });
  }, [askOnClick]);

  const forget = useCallback(async () => {
    scannerRef.current?.dispose();
    scannerRef.current = null;
    await clearWatchFolderHandle();
    removeLocalStorage(WATCH_FOLDER_SEEN_KEY);
    setHandle(null);
    setPermission(null);
    setNewFiles([]);
    setAllFiles([]);
    setError(null);
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    writeWatchFolderEnabled(next);
    setEnabledState(next);
    if (!next) {
      setNewFiles([]);
      setAllFiles([]);
    }
  }, []);

  const dismiss = useCallback((keys: readonly string[]) => scannerRef.current?.dismiss(keys), []);
  const markAllSeen = useCallback(() => scannerRef.current?.markAllSeen(), []);

  const takeFiles = useCallback(
    async (keys: readonly string[]) => {
      const wanted = new Set(keys);
      const picked = allFiles.filter((file) => wanted.has(file.key));
      const files: File[] = [];
      for (const entry of picked) {
        try {
          files.push(await entry.handle.getFile());
        } catch {
          toast.error(`Could not read ${entry.name}`);
        }
      }
      scannerRef.current?.dismiss(picked.map((file) => file.key));
      return files;
    },
    [allFiles]
  );

  const status: WatchFolderStatus = !supported
    ? "unsupported"
    : !loaded
      ? "loading"
      : !handle
        ? "none"
        : !enabled
          ? "off"
          : permission !== "granted"
            ? "needs-permission"
            : error
              ? "error"
              : "watching";

  const api = useMemo<WatchFolderApi>(
    () =>
      supported
        ? {
            supported,
            status,
            folderName: handle?.name ?? null,
            enabled,
            newFiles: status === "watching" ? newFiles : [],
            allFiles: status === "watching" ? allFiles : [],
            error,
            chooseFolder,
            resume,
            forget,
            setEnabled,
            dismiss,
            markAllSeen,
            takeFiles,
          }
        : UNSUPPORTED,
    [
      supported,
      status,
      handle,
      enabled,
      newFiles,
      allFiles,
      error,
      chooseFolder,
      resume,
      forget,
      setEnabled,
      dismiss,
      markAllSeen,
      takeFiles,
    ]
  );

  return <WatchFolderContext.Provider value={api}>{children}</WatchFolderContext.Provider>;
}

/** The blue "new files" dot. */
function NewDot({ className }: { className?: string }) {
  return <span aria-hidden data-slot="watch-folder-dot" className={cn("size-2 rounded-full bg-primary", className)} />;
}

/**
 * The watched folder's row in the sidebar, above Add file (or, with the sidebar
 * turned off, a button in the top bar). A blue dot and a count when new
 * `.torrent` files arrived; it opens a foldout listing them, each to add, or
 * ticked to add several at once. While the browser wants permission again, it reads "Resume
 * watching" and asks on click. Hidden when not watching.
 */
export function WatchFolderButton({
  onAddFiles,
  variant = "sidebar",
}: {
  onAddFiles: (files: File[]) => void;
  variant?: "sidebar" | "toolbar";
}) {
  const watch = useWatchFolder();
  const [open, setOpen] = useState(false);
  // Opening focuses the foldout itself, not its first button (the title's hover-only pencil).
  const popupRef = useRef<HTMLDivElement>(null);
  const toolbar = variant === "toolbar";

  if (watch.status === "needs-permission") {
    const title = `Let torro read “${watch.folderName}” again`;
    return toolbar ? (
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0"
        aria-label="Resume watching folder"
        title={title}
        onClick={() => void watch.resume()}
      >
        <FolderInput />
      </Button>
    ) : (
      <button type="button" className={SIDEBAR_NAV_ITEM_CLASS} title={title} onClick={() => void watch.resume()}>
        <SidebarNavItemContent icon={<FolderInput />} label="Resume watching…" />
      </button>
    );
  }
  if (watch.status !== "watching" && watch.status !== "error") return null;

  const count = watch.newFiles.length;
  const label = "Watch folder";
  const ariaLabel = count ? `${label}: ${count} new torrent file${count === 1 ? "" : "s"}` : label;
  // The row says what it is; the folder's name is in its tooltip and the foldout's title.
  const title = `Watching “${watch.folderName ?? "a folder"}” for .torrent files`;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          toolbar ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="relative shrink-0"
              data-slot="watch-folder-button"
              aria-label={ariaLabel}
              title={title}
            />
          ) : (
            <button
              type="button"
              className={SIDEBAR_NAV_ITEM_CLASS}
              data-slot="watch-folder-row"
              aria-label={ariaLabel}
              title={title}
            />
          )
        }
      >
        <FolderInput />
        {toolbar ? (
          count ? <NewDot className="absolute top-1 right-1 size-1.5" /> : null
        ) : (
          <>
            <span className="min-w-0 flex-1 truncate">{label}</span>
            {count ? (
              <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                {count}
                <NewDot />
              </span>
            ) : null}
          </>
        )}
      </PopoverTrigger>
      <PopoverContent
        side={toolbar ? "bottom" : "right"}
        align={toolbar ? "end" : "start"}
        sideOffset={toolbar ? 4 : 8}
        alignOffset={toolbar ? undefined : -4}
        className="w-80 gap-0 overflow-hidden p-0"
        ref={popupRef}
        initialFocus={popupRef}
      >
        <WatchFolderList
          onAdd={async (keys) => {
            setOpen(false);
            const files = await watch.takeFiles(keys);
            if (files.length) onAddFiles(files);
          }}
          onClose={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

function WatchFolderList({
  onAdd,
  onClose,
}: {
  onAdd: (keys: string[]) => void;
  onClose: () => void;
}) {
  const watch = useWatchFolder();
  const fresh = watch.newFiles;
  const seen = seenFilesToShow(watch.allFiles, fresh);
  const [now] = useState(() => Date.now());
  /** The title shows the name path-style, /Dia/; the browser gives torro only the folder's own name. */
  const folderPath = watch.folderName ? `/${watch.folderName}/` : "the folder";
  const empty = !fresh.length && !seen.shown.length;
  // Ticked files, for adding several at once. Only files still listed count, so
  // one that left the folder (or was added elsewhere) drops out by itself.
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set());
  const listed = [...fresh, ...seen.shown].map((file) => file.key);
  const selected = listed.filter((key) => ticked.has(key));
  const toggle = (keys: readonly string[], on: boolean) =>
    setTicked((prev) => {
      const next = new Set(prev);
      for (const key of keys) {
        if (on) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  const rowProps = (file: WatchedFile<File>) => ({
    file,
    now,
    checked: ticked.has(file.key),
    onCheckedChange: (on: boolean) => toggle([file.key], on),
    onAdd: () => onAdd([file.key]),
  });
  return (
    <>
      {/* The folder's icon and name; hovering the title shows a pencil to choose another folder. */}
      <div className="group/title flex min-w-0 items-center gap-2 border-b py-2 pr-2 pl-3" data-slot="watch-folder-title">
        <Folder className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <PopoverTitle className="min-w-0 truncate text-sm font-medium">{folderPath}</PopoverTitle>
        <Button
          size="icon-xs"
          variant="ghost"
          // Always in the layout, so showing it does not move the title.
          className="shrink-0 text-muted-foreground opacity-0 group-hover/title:opacity-100 hover:text-foreground focus-visible:opacity-100"
          aria-label="Change folder"
          title="Change folder"
          onClick={() => {
            onClose();
            void watch.chooseFolder();
          }}
        >
          <Pencil />
        </Button>
      </div>
      {watch.error ? (
        <p className="px-3 py-4 text-sm text-muted-foreground">{watch.error}</p>
      ) : empty ? (
        <div className="grid gap-1 px-3 py-4 text-sm">
          <p>No .torrent files yet</p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Files saved to {folderPath} show here while torro is open.
          </p>
        </div>
      ) : (
        // New files first, each with a blue dot; then the newest of those already seen.
        <div className="max-h-80 overflow-y-auto pb-1" data-slot="watch-folder-files">
          {fresh.length ? (
            <FileGroup label="New" keys={fresh.map((file) => file.key)} ticked={ticked} onToggle={toggle}>
              {fresh.map((file) => (
                <FileRow key={file.key} isNew {...rowProps(file)} />
              ))}
            </FileGroup>
          ) : null}
          {seen.shown.length ? (
            <FileGroup label="Seen" keys={seen.shown.map((file) => file.key)} ticked={ticked} onToggle={toggle}>
              {seen.shown.map((file) => (
                <FileRow key={file.key} {...rowProps(file)} />
              ))}
            </FileGroup>
          ) : null}
          {seen.hidden ? (
            <p className="px-3 pt-1 text-xs text-muted-foreground">
              + {seen.hidden} older {seen.hidden === 1 ? "file" : "files"}
            </p>
          ) : null}
        </div>
      )}
      {fresh.length || selected.length || watch.error ? (
        <div className="flex items-center justify-end gap-2 border-t px-3 py-2">
          {watch.error ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onClose();
                void watch.chooseFolder();
              }}
            >
              Choose folder…
            </Button>
          ) : selected.length ? (
            // Ticked files replace the footer's usual actions with adding them.
            <>
              <Button size="sm" variant="ghost" onClick={() => setTicked(new Set())}>
                Clear
              </Button>
              <Button size="sm" onClick={() => onAdd(selected)}>
                Add {selected.length}…
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="ghost" onClick={() => watch.markAllSeen()}>
                Mark all as seen
              </Button>
              {fresh.length > 1 ? (
                <Button size="sm" onClick={() => onAdd(fresh.map((file) => file.key))}>
                  Add all new…
                </Button>
              ) : null}
            </>
          )}
        </div>
      ) : null}
    </>
  );
}

/** New or Seen: a heading whose checkbox ticks every file in the group, and the files. */
function FileGroup({
  label,
  keys,
  ticked,
  onToggle,
  children,
}: {
  label: string;
  keys: readonly string[];
  ticked: ReadonlySet<string>;
  onToggle: (keys: readonly string[], on: boolean) => void;
  children: ReactNode;
}) {
  const count = keys.filter((key) => ticked.has(key)).length;
  return (
    <section aria-label={`${label} torrent files`}>
      <div className="flex items-center gap-2.5 pt-2.5 pr-3 pb-1 pl-3">
        <Checkbox
          checked={count > 0 && count === keys.length}
          indeterminate={count > 0 && count < keys.length}
          aria-label={`Select all ${label.toLowerCase()} files`}
          onCheckedChange={(on) => onToggle(keys, Boolean(on))}
        />
        <h3 className="text-xs font-medium text-muted-foreground">{label}</h3>
      </div>
      <ul>{children}</ul>
    </section>
  );
}

/**
 * A .torrent file in the foldout; a new one has a blue dot on its icon. Its
 * checkbox, or a click on its name, ticks it for adding several at once.
 */
function FileRow({
  file,
  isNew,
  now,
  checked,
  onCheckedChange,
  onAdd,
}: {
  file: WatchedFile<File>;
  isNew?: boolean;
  now: number;
  checked: boolean;
  onCheckedChange: (on: boolean) => void;
  onAdd: () => void;
}) {
  return (
    <li
      className="flex min-w-0 items-center gap-2.5 py-1 pr-3 pl-3"
      data-new={isNew ? "" : undefined}
      data-checked={checked ? "" : undefined}
      onClick={() => onCheckedChange(!checked)}
    >
      <Checkbox
        checked={checked}
        aria-label={`Select ${file.name}`}
        onClick={(event) => event.stopPropagation()}
        onCheckedChange={(on) => onCheckedChange(Boolean(on))}
      />
      <span className="relative shrink-0">
        <FileIcon className="size-4 text-muted-foreground" aria-hidden />
        {isNew ? (
          <span
            aria-hidden
            data-slot="watch-folder-dot"
            className="absolute -top-1 -right-1.5 size-2 rounded-full bg-primary ring-2 ring-popover"
          />
        ) : null}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm", isNew && "font-medium")} title={file.name}>
          {file.name.replace(/\.torrent$/i, "")}
          {isNew ? <span className="sr-only"> (new)</span> : null}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatBytes(file.size)} · {formatFileAge(file.lastModified, now)}
        </p>
      </div>
      <Button
        size="xs"
        variant="outline"
        onClick={(event) => {
          event.stopPropagation();
          onAdd();
        }}
      >
        Add…
      </Button>
    </li>
  );
}
