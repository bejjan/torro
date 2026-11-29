"use client";

import { useEffect, useRef, useState } from "react";
import { Brand } from "@/components/app/brand";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getStoredClientKind, rpc, type ClientKind } from "@/lib/deluge/client";
import {
  ABOUT_APP_NAME,
  ABOUT_CLIENT_LINKS,
  ABOUT_LICENSE,
  ABOUT_LICENSE_URL,
  ABOUT_NOT_CONNECTED,
  ABOUT_TAGLINE,
  ABOUT_UNAVAILABLE,
  aboutVersionRows,
  loadAboutInfo,
  type AboutInfo,
  type AboutVersionRow,
} from "@/lib/deluge/about";
import { cn } from "@/lib/utils";

function VersionRow({
  row,
  loading,
  connected,
}: {
  row: AboutVersionRow;
  loading: boolean;
  connected: boolean;
}) {
  let text = row.value;
  if (row.fromClient && loading) text = "…";
  else if (row.fromClient && !connected) text = ABOUT_NOT_CONNECTED;
  return (
    <div className="flex items-baseline justify-between gap-4 px-3 py-2">
      <dt className="shrink-0 text-muted-foreground">{row.label}</dt>
      <dd
        className={cn(
          "min-w-0 truncate text-right font-medium tabular-nums",
          text ? "text-foreground" : "text-muted-foreground"
        )}
        title={text ?? undefined}
      >
        {text ?? ABOUT_UNAVAILABLE}
      </dd>
    </div>
  );
}

export function AboutDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [info, setInfo] = useState<AboutInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [kind, setKind] = useState<ClientKind>("deluge");
  // Focus the dialog itself, not the first link, so opening it from the
  // keyboard does not ring (or let Enter follow) the license link.
  const popupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setKind(getStoredClientKind());
    setLoading(true);
    void loadAboutInfo(rpc)
      .then((next) => {
        if (!cancelled) setInfo(next);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const rows = aboutVersionRows(kind, info);
  const clientLink = ABOUT_CLIENT_LINKS[kind];
  const connected = info?.connected ?? true;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent ref={popupRef} initialFocus={popupRef} className="gap-5 pt-6 sm:max-w-sm">
        <DialogHeader className="items-center gap-3 text-center">
          <Brand
            className="flex-col gap-2"
            markClassName="size-12"
            wordmarkClassName="text-xl"
          />
          <DialogTitle className="sr-only">About {ABOUT_APP_NAME}</DialogTitle>
          <DialogDescription className="max-w-64 text-balance">{ABOUT_TAGLINE}</DialogDescription>
        </DialogHeader>
        <dl className="divide-y rounded-lg border text-sm">
          {rows.map((row) => (
            <VersionRow key={row.label} row={row} loading={loading} connected={connected} />
          ))}
        </dl>
        <p className="flex flex-wrap items-center justify-center gap-x-2 text-xs text-muted-foreground [&_a]:whitespace-nowrap [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground">
          <a href={ABOUT_LICENSE_URL} target="_blank" rel="noreferrer">
            {ABOUT_LICENSE} license
          </a>
          <span aria-hidden>·</span>
          <a href={clientLink.url} target="_blank" rel="noreferrer">
            {clientLink.label}
          </a>
        </p>
      </DialogContent>
    </Dialog>
  );
}
