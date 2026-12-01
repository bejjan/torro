"use client";

import { useEffect, useReducer, useState, type ReactNode } from "react";
import { Check, ExternalLink, FolderInput, Magnet } from "lucide-react";
import { toast } from "sonner";
import { ArtPanel, FolderArt, MagnetArt } from "@/components/app/browser-integrations-art";
import { useWatchFolder, type WatchFolderApi } from "@/components/app/watch-folder";
import { PrefRow, PrefSection, PrefSwitch } from "@/components/app/pref-ui";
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
  MAGNET_TEST_LINK,
  registerMagnetHandler,
  wasMagnetHandlerAsked,
} from "@/lib/browser-integrations/magnet-handler";
import {
  installPromptAvailable,
  promptInstall,
  runningAsApp,
  subscribeLaunchQueue,
  supportsFileHandling,
  wasJustInstalled,
} from "@/lib/browser-integrations/launch-queue";
import {
  markIntegrationsPromptShown,
  shouldOfferIntegrations,
  wasIntegrationsPromptShown,
} from "@/lib/browser-integrations/prefs";
import { browserEnv, supportsMagnetHandler } from "@/lib/browser-integrations/support";
import { cn } from "@/lib/utils";

const MAGNET_TITLE = "Open magnet links in torro";
const MAGNET_TEXT =
  "Click a magnet link on any site and it opens here, in the Add dialog, ready for you to check and add.";
const WATCH_TITLE = "Watch a folder for .torrent files";
const WATCH_TEXT =
  "Pick a folder you save .torrent files to. When a new one lands there, torro shows it in the sidebar with a blue dot, ready to add.";
/**
 * Chromium won't hand a page the Downloads folder itself (or the home folder):
 * "contains system files". A folder inside it is fine.
 */
const WATCH_HINT =
  "Browsers don’t allow the Downloads folder itself. Have the browser save downloads to a folder inside it (in Chrome: Settings → Downloads → Location), and pick that.";
/** What a click on Set up does, since the browser does not tell torro. */
const MAGNET_ASKED_TEXT =
  "Your browser asks once, in a small prompt at the edge of the address bar that folds away after a few seconds. Allow it there. If nothing shows, reset this site’s permissions from the address bar and try again.";

function useMagnetSupported() {
  const [supported] = useState(() => supportsMagnetHandler(browserEnv()));
  return supported;
}

function askForMagnetLinks(): boolean {
  if (registerMagnetHandler()) return true;
  toast.error("This browser would not register torro for magnet links");
  return false;
}

/** Opens torro in a new tab if it is the magnet handler; otherwise whatever the browser does with magnet links. */
function MagnetTestLink({ className }: { className?: string }) {
  return (
    <a
      href={MAGNET_TEST_LINK}
      target="_blank"
      rel="noreferrer"
      className={cn(
        "inline-flex items-center gap-1 text-primary underline-offset-3 hover:underline focus-visible:underline focus-visible:outline-none",
        className
      )}
    >
      Try a test link
      <ExternalLink className="size-3" aria-hidden />
    </a>
  );
}

type WizardStep = "magnet" | "folder";

/** Fired by Settings to open the wizard again, from its first step. */
const SHOW_SETUP_EVENT = "torro:show-browser-setup";

export function showBrowserSetup() {
  window.dispatchEvent(new Event(SHOW_SETUP_EVENT));
}

/**
 * Asked once, after signing in: a short wizard with a step for opening magnet
 * links in torro and a step for watching a folder. Each step shows only where
 * this browser can do it; with neither, the wizard never opens. Closing it any
 * way (Not now, Done, Escape) is remembered.
 */
export function BrowserIntegrationsDialog({ ready }: { ready: boolean }) {
  const magnetSupported = useMagnetSupported();
  const watch = useWatchFolder();
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const [magnetAsked, setMagnetAsked] = useState(false);
  const watchReady = watch.status !== "loading";

  useEffect(() => {
    if (!ready || !watchReady) return;
    if (
      shouldOfferIntegrations({
        shownBefore: wasIntegrationsPromptShown(),
        magnetSupported,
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
  if (magnetSupported) steps.push("magnet");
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
  const done = step === "magnet" ? magnetAsked : folderChosen;
  const forward = () => (last ? close() : setIndex(current + 1));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden p-0 sm:max-w-md"
        data-slot="browser-integrations-dialog"
        data-step={step}
      >
        <div key={step} className="grid min-w-0 gap-4 p-4 pb-5 duration-300 animate-in fade-in-0 slide-in-from-right-3">
          <ArtPanel>{step === "magnet" ? <MagnetArt /> : <FolderArt />}</ArtPanel>
          <DialogHeader className="gap-1.5 px-0.5">
            <p className="text-xs font-medium text-muted-foreground">
              {steps.length > 1 ? `Browser setup · Step ${current + 1} of ${steps.length}` : "Browser setup"}
            </p>
            <DialogTitle>{step === "magnet" ? MAGNET_TITLE : WATCH_TITLE}</DialogTitle>
            <DialogDescription className="leading-relaxed">
              {step === "magnet" ? MAGNET_TEXT : WATCH_TEXT}
            </DialogDescription>
          </DialogHeader>
          <div className="min-w-0 px-0.5">
            {step === "magnet" ? (
              magnetAsked ? (
                <StepDone title="Sent to your browser">
                  {MAGNET_ASKED_TEXT} <MagnetTestLink />
                </StepDone>
              ) : (
                <Button onClick={() => setMagnetAsked(askForMagnetLinks())}>
                  <Magnet /> Set up magnet links…
                </Button>
              )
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
              <div className="grid justify-items-start gap-2">
                <Button onClick={() => void watch.chooseFolder()}>
                  <FolderInput /> Choose a folder…
                </Button>
                <p className="text-xs leading-relaxed text-muted-foreground">{WATCH_HINT}</p>
              </div>
            )}
          </div>
        </div>
        <DialogFooter className="mx-0 mb-0 flex-row items-center justify-between gap-2 sm:justify-between">
          <StepDots count={steps.length} current={current} />
          <div className="flex items-center gap-2">
            {current > 0 ? (
              <Button variant="ghost" onClick={() => setIndex(current - 1)}>
                Back
              </Button>
            ) : (
              <Button variant="ghost" onClick={close}>
                Not now
              </Button>
            )}
            {done || steps.length > 1 ? (
              <Button variant={done ? "default" : "outline"} onClick={forward}>
                {done ? (last ? "Done" : "Next") : "Skip"}
              </Button>
            ) : null}
          </div>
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

/** Install state for the "Open .torrent files" row, kept current with the browser's install events. */
function useAppInstall() {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => subscribeLaunchQueue(refresh), []);
  const [supported] = useState(supportsFileHandling);
  const [asApp] = useState(runningAsApp);
  return { supported, asApp, canInstall: installPromptAvailable(), justInstalled: wasJustInstalled() };
}

function openFilesDescription(app: ReturnType<typeof useAppInstall>): string {
  if (app.asApp) {
    return "torro opens .torrent files from Finder and from the browser’s downloads, and magnet links. To use it for every .torrent file, choose Get Info on one in Finder, pick torro under Open with, then Change All.";
  }
  if (app.justInstalled) {
    return "Installed. Open torro from its own window (in the Dock or Launchpad); .torrent files and magnet links then open in it.";
  }
  if (app.canInstall) {
    return "Install torro as an app. It can then open .torrent files from Finder and the browser’s downloads, and magnet links, without watching a folder.";
  }
  return "Install torro as an app from the browser’s menu (in Chrome: Cast, save and share → Install page as app). If it’s already installed, open it from its own window.";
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

/**
 * Settings → Interface: register for magnet links again, and choose, change or
 * remove the watched folder or turn watching off. Shows only what this browser
 * supports, and nothing at all where it supports neither.
 */
export function BrowserIntegrationsSettings() {
  const magnetSupported = useMagnetSupported();
  const watch = useWatchFolder();
  const app = useAppInstall();
  const [magnetAsked, setMagnetAsked] = useState(() => wasMagnetHandlerAsked());
  if (!magnetSupported && !watch.supported && !app.supported) return null;

  const hasFolder = watch.folderName != null && watch.status !== "none";
  return (
    <PrefSection
      title="Browser"
      description="Shortcuts for this browser only. Other browsers and devices keep their own."
    >
      {magnetSupported ? (
        <PrefRow
          label="Magnet links"
          description="Open magnet links from other sites in torro. Browsers don’t say whether this is already set up, so register again if links don’t open here."
        >
          <div className="flex flex-wrap items-center gap-3">
            {magnetAsked ? <MagnetTestLink className="text-sm" /> : null}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                if (!askForMagnetLinks()) return;
                setMagnetAsked(true);
                toast.message("Sent to your browser", { description: MAGNET_ASKED_TEXT });
              }}
            >
              {magnetAsked ? "Register again…" : "Register…"}
            </Button>
          </div>
        </PrefRow>
      ) : null}
      {watch.supported ? (
        <>
          <PrefSwitch
            label="Watch a folder"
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
      {magnetSupported || watch.supported ? (
        <PrefRow label="Setup guide" description="Walk through these again, one step at a time.">
          <Button size="sm" variant="ghost" onClick={showBrowserSetup}>
            Show setup again…
          </Button>
        </PrefRow>
      ) : null}
    </PrefSection>
  );
}
