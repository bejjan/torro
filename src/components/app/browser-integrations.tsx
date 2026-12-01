"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, FolderInput, Magnet } from "lucide-react";
import { toast } from "sonner";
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
import { registerMagnetHandler, wasMagnetHandlerAsked } from "@/lib/browser-integrations/magnet-handler";
import {
  markIntegrationsPromptShown,
  shouldOfferIntegrations,
  wasIntegrationsPromptShown,
} from "@/lib/browser-integrations/prefs";
import { browserEnv, supportsMagnetHandler } from "@/lib/browser-integrations/support";
import { cn } from "@/lib/utils";

const MAGNET_TITLE = "Open magnet links in torro";
const MAGNET_TEXT = "Magnet links on other sites open here, ready to add. Your browser asks you to confirm.";
const WATCH_TITLE = "Watch a folder for .torrent files";
const WATCH_TEXT = "Pick a folder such as Downloads. New .torrent files saved there show up in the sidebar.";

function useMagnetSupported() {
  const [supported] = useState(() => supportsMagnetHandler(browserEnv()));
  return supported;
}

function askForMagnetLinks(): boolean {
  if (registerMagnetHandler()) return true;
  toast.error("This browser would not register torro for magnet links");
  return false;
}

/**
 * Asked once, after signing in: open magnet links in torro, and watch a folder.
 * Each is offered only where this browser can do it; with neither, the dialog
 * never opens. Closing it any way (Not now, Done, Escape) is remembered.
 */
export function BrowserIntegrationsDialog({ ready }: { ready: boolean }) {
  const magnetSupported = useMagnetSupported();
  const watch = useWatchFolder();
  const [open, setOpen] = useState(false);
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

  const close = () => {
    markIntegrationsPromptShown();
    setOpen(false);
  };
  const folderChosen = watch.status !== "none" && watch.status !== "unsupported" && watch.status !== "loading";
  const didSomething = magnetAsked || folderChosen;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      <DialogContent className="gap-5 sm:max-w-md" data-slot="browser-integrations-dialog">
        <DialogHeader>
          <DialogTitle>Use torro from your browser</DialogTitle>
          <DialogDescription>
            Optional, and only for this browser. You can change these later in Settings, under Interface.
          </DialogDescription>
        </DialogHeader>
        <ul className="divide-y overflow-hidden rounded-xl border bg-card/70">
          {magnetSupported ? (
            <OfferRow
              icon={<Magnet />}
              title={MAGNET_TITLE}
              text={MAGNET_TEXT}
              done={magnetAsked ? "Requested" : null}
              action={
                <Button size="sm" variant="outline" onClick={() => setMagnetAsked(askForMagnetLinks())}>
                  Set up…
                </Button>
              }
            />
          ) : null}
          {watch.supported ? (
            <OfferRow
              icon={<FolderInput />}
              title={WATCH_TITLE}
              text={WATCH_TEXT}
              done={folderChosen ? (watch.folderName ?? "Chosen") : null}
              action={
                <Button size="sm" variant="outline" onClick={() => void watch.chooseFolder()}>
                  Choose folder…
                </Button>
              }
            />
          ) : null}
        </ul>
        <DialogFooter>
          {didSomething ? (
            <Button onClick={close}>Done</Button>
          ) : (
            <Button variant="outline" onClick={close}>
              Not now
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function OfferRow({
  icon,
  title,
  text,
  done,
  action,
}: {
  icon: ReactNode;
  title: string;
  text: string;
  /** Shown in place of the action once it is done. */
  done: string | null;
  action: ReactNode;
}) {
  return (
    <li className="flex min-w-0 items-start gap-3 px-3.5 py-3">
      <span
        aria-hidden
        className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary [&_svg]:size-4"
      >
        {icon}
      </span>
      <div className="grid min-w-0 flex-1 gap-2">
        <div className="min-w-0">
          <p className="text-sm leading-snug font-medium">{title}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{text}</p>
        </div>
        <div className="flex min-w-0 items-center">
          {done ? (
            <span className="flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
              <Check className="size-4 shrink-0 text-primary" aria-hidden />
              <span className="truncate">{done}</span>
            </span>
          ) : (
            action
          )}
        </div>
      </div>
    </li>
  );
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
  const [magnetAsked, setMagnetAsked] = useState(() => wasMagnetHandlerAsked());
  if (!magnetSupported && !watch.supported) return null;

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
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (askForMagnetLinks()) setMagnetAsked(true);
            }}
          >
            {magnetAsked ? "Register again…" : "Register…"}
          </Button>
        </PrefRow>
      ) : null}
      {watch.supported ? (
        <>
          <PrefSwitch
            label="Watch a folder"
            description="Show new .torrent files from a folder in the sidebar, ready to add."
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
    </PrefSection>
  );
}
