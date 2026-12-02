"use client";

import { useEffect, useReducer, useState, type ReactNode } from "react";
import { AppWindow, Check, Download, FolderInput, Magnet } from "lucide-react";
import { AppArt, ArtPanel, FolderArt } from "@/components/app/browser-integrations-art";
import { useWatchFolder, type WatchFolderApi } from "@/components/app/watch-folder";
import { PrefPage, PrefRow, PrefSection, PrefSwitch } from "@/components/app/pref-ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  installPromptAvailable,
  promptInstall,
  runningAsApp,
  subscribeLaunchQueue,
  wasJustInstalled,
} from "@/lib/browser-integrations/launch-queue";
import {
  markIntegrationsPromptShown,
  shouldOfferIntegrations,
  wasIntegrationsPromptShown,
} from "@/lib/browser-integrations/prefs";
import { browserEnv, supportsAppInstall, supportsWatchFolder } from "@/lib/browser-integrations/support";
import { cn } from "@/lib/utils";

const APP_TITLE = "Install torro as an app";
const APP_TEXT = "torro gets its own window, and your downloaded torrents open straight in it.";
const WATCH_TITLE = "Watch folder";
const WATCH_TEXT =
  "Pick a folder you save .torrent files to. When a new one lands there, torro shows it in the sidebar with a blue dot, ready to add.";
/**
 * Chromium won't hand a page the Downloads folder itself (or the home folder):
 * "contains system files". A folder inside it is fine.
 */
const WATCH_HINT =
  "Browsers don’t allow the Downloads folder itself. Have the browser save downloads to a folder inside it (in Chrome: Settings → Downloads → Location), and pick that.";

/** Finder and the Dock on a Mac; generic words elsewhere. */
function platformWords() {
  const mac = typeof navigator !== "undefined" && /Mac/.test(navigator.userAgent);
  return mac
    ? {
        files: "Finder",
        dock: "the Dock",
        makeDefault: "In Finder, choose Get Info on a .torrent file, pick torro under Open with, then Change All.",
      }
    : {
        files: "your file manager",
        dock: "the taskbar",
        makeDefault: "In your file manager, open a .torrent file’s Open with menu, choose torro, and make it the default.",
      };
}

/** Install state, kept current with the browser's install events. */
function useAppInstall() {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => subscribeLaunchQueue(refresh), []);
  const [supported] = useState(() => supportsAppInstall(browserEnv()));
  const [asApp] = useState(runningAsApp);
  return { supported, asApp, canInstall: installPromptAvailable(), justInstalled: wasJustInstalled() };
}

type AppInstall = ReturnType<typeof useAppInstall>;

/** What an installed torro does, for the wizard's app step. */
function AppBenefits() {
  const words = platformWords();
  const items: { icon: ReactNode; text: string }[] = [
    {
      icon: <Download />,
      text: "Downloaded .torrent files open in torro.",
    },
    { icon: <Magnet />, text: "Magnet links on other sites open in torro." },
    { icon: <AppWindow />, text: `Its own window and icon in ${words.dock}.` },
  ];
  return (
    <ul className="grid gap-2">
      {items.map((item) => (
        <li key={item.text} className="flex min-w-0 items-start gap-2.5 text-sm leading-snug">
          <span className="mt-px flex size-5 shrink-0 items-center justify-center rounded-md bg-muted text-foreground [&_svg]:size-3.5">
            {item.icon}
          </span>
          <span className="min-w-0">{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

/** How to install: the browser's own Install dialog where it offers one, else where to find it. */
function AppHowTo({ app }: { app: AppInstall }) {
  const words = platformWords();
  if (app.justInstalled) {
    return (
      <StepDone title="torro is installed">
        Open it from {words.dock} or Launchpad. To open every .torrent file with torro: {words.makeDefault}
      </StepDone>
    );
  }
  return (
    <HowToBox>
      <HowToStep n={1}>
        {app.canInstall ? (
          <span className="grid justify-items-start gap-1.5">
            <span>Install torro. Chrome asks you to confirm.</span>
            <Button size="sm" onClick={() => void promptInstall()}>
              <AppWindow /> Install torro…
            </Button>
          </span>
        ) : (
          <>
            In Chrome, click the install icon at the right end of the address bar, or open the ⋮ menu and choose
            Cast, save and share → Install page as app. If torro is installed already, open it from {words.dock}.
          </>
        )}
      </HowToStep>
      <HowToStep n={2}>To open every .torrent file with torro: {words.makeDefault}</HowToStep>
    </HowToBox>
  );
}

/** A small box of numbered steps, on the wizard's steps. */
function HowToBox({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-2.5 rounded-lg border bg-muted/30 px-3 py-2.5">
      <p className="text-xs font-medium text-muted-foreground">How to</p>
      <ol className="grid gap-2 text-xs leading-relaxed text-muted-foreground">{children}</ol>
    </div>
  );
}

function HowToStep({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex min-w-0 items-start gap-2">
      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-[10px] font-semibold text-foreground tabular-nums">
        {n}
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

type WizardStep = "app" | "folder";

/** Fired by Settings to open the wizard again, from its first step. */
const SHOW_SETUP_EVENT = "torro:show-browser-setup";

export function showBrowserSetup() {
  window.dispatchEvent(new Event(SHOW_SETUP_EVENT));
}

/**
 * Asked once, after signing in: a short wizard with a step for installing torro
 * as an app (which opens .torrent files and magnet links) and a step for
 * watching a folder. Each step shows only where this browser can do it; with
 * neither, the wizard never opens. Closing it any way (Done, Escape) is remembered.
 */
export function BrowserIntegrationsDialog({ ready }: { ready: boolean }) {
  const app = useAppInstall();
  const watch = useWatchFolder();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  // Already running as the app: nothing to install.
  const offerApp = app.supported && !app.asApp;
  const watchReady = watch.status !== "loading";

  useEffect(() => {
    if (!ready || !watchReady) return;
    if (
      shouldOfferIntegrations({
        shownBefore: wasIntegrationsPromptShown(),
        appInstallSupported: offerApp,
        watchFolderSupported: watch.supported,
      })
    ) {
      setOpen(true);
    }
    // Decided once per sign-in, when the shell and the saved folder are loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, watchReady]);

  useEffect(() => {
    const show = () => {
      setIndex(0);
      setOpen(true);
    };
    window.addEventListener(SHOW_SETUP_EVENT, show);
    return () => window.removeEventListener(SHOW_SETUP_EVENT, show);
  }, []);

  const steps: WizardStep[] = [];
  if (offerApp) steps.push("app");
  if (watch.supported) steps.push("folder");
  if (!steps.length) return null;
  const current = Math.min(index, steps.length - 1);
  const step = steps[current]!;
  const last = current === steps.length - 1;

  const close = () => {
    markIntegrationsPromptShown();
    setOpen(false);
  };
  const folderChosen = watch.status !== "none" && watch.status !== "unsupported" && watch.status !== "loading";
  const forward = () => (last ? close() : setIndex(current + 1));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent
        showCloseButton={false}
        className="grid-rows-[minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:max-w-md"
        data-slot="browser-integrations-dialog"
        data-step={step}
      >
        <div
          key={step}
          // A column whose parts keep their size, so a short window scrolls the step instead of squashing it.
          className="flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto p-4 pb-5 duration-300 animate-in fade-in-0 slide-in-from-right-3 *:shrink-0"
        >
          <ArtPanel>{step === "app" ? <AppArt /> : <FolderArt />}</ArtPanel>
          <DialogHeader className="gap-1.5 px-0.5">
            <DialogTitle>{step === "app" ? APP_TITLE : WATCH_TITLE}</DialogTitle>
            <DialogDescription className="leading-relaxed">{step === "app" ? APP_TEXT : WATCH_TEXT}</DialogDescription>
          </DialogHeader>
          <div className="grid min-w-0 gap-4 px-0.5">
            {step === "app" ? (
              <>
                <AppBenefits />
                <AppHowTo app={app} />
              </>
            ) : folderChosen ? (
              <StepDone title={`Watching “${watch.folderName ?? "your folder"}”`}>
                New .torrent files saved there show up in the sidebar while torro is open.{" "}
                <button
                  type="button"
                  className="text-primary underline-offset-3 hover:underline focus-visible:underline focus-visible:outline-none"
                  onClick={() => void watch.chooseFolder()}
                >
                  Choose another folder
                </button>
              </StepDone>
            ) : (
              <div className="grid justify-items-start gap-4">
                <Button onClick={() => void watch.chooseFolder()}>
                  <FolderInput /> Choose a folder…
                </Button>
                <HowToBox>
                  <HowToStep n={1}>
                    Browsers don’t allow the Downloads folder itself. In Chrome, open Settings → Downloads →
                    Location and pick a folder inside Downloads, such as Torrents.
                  </HowToStep>
                  <HowToStep n={2}>Choose that folder here. New .torrent files you download land in it.</HowToStep>
                </HowToBox>
              </div>
            )}
          </div>
        </div>
        {/* Back on the left, the step dots centered, Next (Done on the last step) on the right. */}
        <DialogFooter className="mx-0 mb-0 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="justify-self-start">
            {current > 0 ? (
              <Button variant="ghost" onClick={() => setIndex(current - 1)}>
                Back
              </Button>
            ) : null}
          </div>
          <StepDots count={steps.length} current={current} />
          <Button className="justify-self-end" onClick={forward}>
            {last ? "Done" : "Next"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StepDone({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 rounded-lg border border-primary/25 bg-primary/5 px-3 py-2.5">
      <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Check className="size-3" strokeWidth={3} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm leading-snug font-medium">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

function StepDots({ count, current }: { count: number; current: number }) {
  if (count < 2) return <span />;
  return (
    <div className="flex items-center gap-1.5" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-1.5 rounded-full transition-all duration-300",
            i === current ? "w-4 bg-primary" : "w-1.5 bg-muted-foreground/30"
          )}
        />
      ))}
    </div>
  );
}

function openFilesDescription(app: AppInstall): string {
  const words = platformWords();
  if (app.asApp) {
    return `torro opens .torrent files from ${words.files} and the browser’s downloads, and magnet links. To open every .torrent file with torro: ${words.makeDefault}`;
  }
  if (app.justInstalled) {
    return `Installed. Open torro from ${words.dock}; .torrent files and magnet links then open in it.`;
  }
  if (app.canInstall) {
    return "Install torro as an app. It then opens .torrent files from your downloads and magnet links, with no folder to watch.";
  }
  return `Install torro as an app (in Chrome: ⋮ menu → Cast, save and share → Install page as app). If it’s installed already, open it from ${words.dock}.`;
}

function folderDescription(watch: WatchFolderApi): string {
  switch (watch.status) {
    case "watching":
      return "torro checks it every few seconds while a torro tab is open.";
    case "off":
      return "Folder watching is turned off.";
    case "needs-permission":
      return "Your browser needs your OK before torro can read it again.";
    case "error":
      return watch.error ?? "The folder can’t be read.";
    default:
      return "No folder chosen.";
  }
}

/** Settings' own page for torro, next to the client's pages. */
export const TORRO_PREF_PAGE = { id: "torro", label: "torro" } as const;

/** Whether the torro page has anything to show in this browser. */
export function useTorroPrefPageAvailable(): boolean {
  const [available] = useState(() => {
    const env = browserEnv();
    return supportsAppInstall(env) || supportsWatchFolder(env);
  });
  return available;
}

export function TorroPrefPage() {
  return (
    <PrefPage title="torro" description="How torro works with this browser.">
      <BrowserIntegrationsSettings />
    </PrefPage>
  );
}

/**
 * Settings → torro: install torro as an app, choose, change or remove the
 * watched folder or turn watching off, and open the setup wizard again. Shows only what this browser
 * supports, and nothing at all where it supports neither.
 */
export function BrowserIntegrationsSettings() {
  const watch = useWatchFolder();
  const app = useAppInstall();
  if (!watch.supported && !app.supported) return null;

  const hasFolder = watch.folderName != null && watch.status !== "none";
  return (
    <PrefSection
      title="Browser"
      description="Shortcuts for this browser only. Other browsers and devices keep their own."
    >
      {watch.supported ? (
        <>
          <PrefSwitch
            label="Watch folder"
            description={`Show new .torrent files from a folder in the sidebar, ready to add. ${WATCH_HINT}`}
            checked={hasFolder && watch.enabled}
            onChange={(on) => {
              if (!on) watch.setEnabled(false);
              else if (hasFolder) watch.setEnabled(true);
              else void watch.chooseFolder();
            }}
          />
          <PrefRow
            label={hasFolder ? watch.folderName! : "Folder"}
            description={folderDescription(watch)}
          >
            <div className={cn("flex flex-wrap items-center gap-2")}>
              {watch.status === "needs-permission" ? (
                <Button size="sm" onClick={() => void watch.resume()}>
                  Resume watching
                </Button>
              ) : null}
              <Button size="sm" variant="outline" onClick={() => void watch.chooseFolder()}>
                {hasFolder ? "Change…" : "Choose…"}
              </Button>
              {hasFolder ? (
                <Button size="sm" variant="ghost" onClick={() => void watch.forget()}>
                  Remove
                </Button>
              ) : null}
            </div>
          </PrefRow>
        </>
      ) : null}
      {app.supported ? (
        <PrefRow label="Open .torrent files with torro" description={openFilesDescription(app)}>
          {app.canInstall && !app.asApp ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void promptInstall();
              }}
            >
              Install torro…
            </Button>
          ) : null}
        </PrefRow>
      ) : null}
      {(app.supported && !app.asApp) || watch.supported ? (
        <PrefRow label="Setup guide" description="Walk through these again, one step at a time.">
          <Button size="sm" variant="ghost" onClick={showBrowserSetup}>
            Show setup again…
          </Button>
        </PrefRow>
      ) : null}
    </PrefSection>
  );
}
