"use client";

import { useId, useState } from "react";
import { toast } from "sonner";
import { LocationInput } from "@/components/app/location-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useLocationHistory } from "@/hooks/use-location-history";
import { clientCapabilities, getStoredClientKind, rpc } from "@/lib/deluge/client";
import { buildTorrentOptionsPayload, optionLimitInput } from "@/lib/deluge/torrent-options";
import type { TorrentStatus } from "@/lib/deluge/types";
import { cn } from "@/lib/utils";

export function OptionsForm({ torrentId, torrent }: { torrentId: string; torrent: TorrentStatus }) {
  const uid = useId();
  const kind = getStoredClientKind();
  const caps = clientCapabilities(kind);
  const deluge = kind === "deluge";
  const [maxDown, setMaxDown] = useState(optionLimitInput(torrent.max_download_speed));
  const [maxUp, setMaxUp] = useState(optionLimitInput(torrent.max_upload_speed));
  const [maxConn, setMaxConn] = useState(optionLimitInput(torrent.max_connections));
  const [maxSlots, setMaxSlots] = useState(optionLimitInput(torrent.max_upload_slots));
  const [auto, setAuto] = useState(Boolean(torrent.is_auto_managed));
  const [stopRatio, setStopRatio] = useState(Boolean(torrent.stop_at_ratio));
  const [ratio, setRatio] = useState(String(torrent.stop_ratio ?? ""));
  const [removeAt, setRemoveAt] = useState(Boolean(torrent.remove_at_ratio));
  const [move, setMove] = useState(Boolean(torrent.move_completed));
  const [movePath, setMovePath] = useState(torrent.move_completed_path ?? "");
  const [superSeed, setSuperSeed] = useState(Boolean(torrent.super_seeding));
  const [firstLast, setFirstLast] = useState(Boolean(torrent.prioritize_first_last));
  const locationHistory = useLocationHistory();

  async function save() {
    try {
      await rpc("core.set_torrent_options", [
        [torrentId],
        buildTorrentOptionsPayload({
          maxDownloadSpeed: maxDown,
          maxUploadSpeed: maxUp,
          maxConnections: maxConn,
          maxUploadSlots: maxSlots,
          isAutoManaged: auto,
          stopAtRatio: stopRatio,
          stopRatio: ratio,
          removeAtRatio: removeAt,
          moveCompleted: move,
          moveCompletedPath: movePath,
          superSeeding: superSeed,
          prioritizeFirstLast: firstLast,
        }),
      ]);
      if (deluge && move) locationHistory.remember([movePath]);
      toast.success("Options saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    }
  }

  const autoLabel =
    kind === "transmission"
      ? { label: "Session limits", hint: "Honor session limits" }
      : kind === "qbittorrent"
        ? { label: "Auto management", hint: "Automatic Torrent Management" }
        : { label: "Auto managed" };

  return (
    <form
      className="grid min-w-0 grid-cols-1 gap-x-8 @min-[40rem]:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <OptionGroup title="Speed limits">
        <OptionRow htmlFor={`${uid}-down`} label="Download">
          <NumInput id={`${uid}-down`} value={maxDown} onChange={setMaxDown} suffix="KiB/s" unlimited />
        </OptionRow>
        <OptionRow htmlFor={`${uid}-up`} label="Upload">
          <NumInput id={`${uid}-up`} value={maxUp} onChange={setMaxUp} suffix="KiB/s" unlimited />
        </OptionRow>
        {deluge ? (
          <>
            <OptionRow htmlFor={`${uid}-conn`} label="Connections">
              <NumInput id={`${uid}-conn`} value={maxConn} onChange={setMaxConn} unlimited />
            </OptionRow>
            <OptionRow htmlFor={`${uid}-slots`} label="Upload slots">
              <NumInput id={`${uid}-slots`} value={maxSlots} onChange={setMaxSlots} unlimited />
            </OptionRow>
          </>
        ) : null}
      </OptionGroup>

      <OptionGroup title="Ratio">
        <OptionRow htmlFor={`${uid}-stop`} label="Stop at ratio">
          <div className="flex min-w-0 items-center gap-2.5">
            <Switch id={`${uid}-stop`} size="sm" checked={Boolean(stopRatio)} onCheckedChange={setStopRatio} />
            <NumInput
              id={`${uid}-ratio`}
              aria-label="Stop ratio"
              value={ratio}
              onChange={setRatio}
              disabled={!stopRatio}
              className="max-w-20"
            />
          </div>
        </OptionRow>
        {deluge ? (
          <OptionRow htmlFor={`${uid}-remove`} label="Remove at ratio">
            <Switch
              id={`${uid}-remove`}
              size="sm"
              checked={Boolean(removeAt)}
              onCheckedChange={setRemoveAt}
              disabled={!stopRatio}
            />
          </OptionRow>
        ) : null}
      </OptionGroup>

      {deluge ? (
        <OptionGroup title="Location">
          <OptionRow htmlFor={`${uid}-move`} label="Move completed">
            <Switch id={`${uid}-move`} size="sm" checked={Boolean(move)} onCheckedChange={setMove} />
          </OptionRow>
          <OptionRow htmlFor={`${uid}-move-path`} label="Move to">
            <LocationInput
              id={`${uid}-move-path`}
              value={movePath}
              disabled={!move}
              onValueChange={setMovePath}
              locations={locationHistory.locations}
              onForget={locationHistory.forget}
              inputClassName="h-7 min-w-0 w-full font-mono text-xs"
            />
          </OptionRow>
        </OptionGroup>
      ) : null}

      <OptionGroup title="Flags">
        <OptionRow htmlFor={`${uid}-auto`} label={autoLabel.label} hint={autoLabel.hint}>
          <Switch id={`${uid}-auto`} size="sm" checked={Boolean(auto)} onCheckedChange={setAuto} />
        </OptionRow>
        {caps.superSeeding ? (
          <OptionRow htmlFor={`${uid}-super`} label="Super seeding">
            <Switch id={`${uid}-super`} size="sm" checked={Boolean(superSeed)} onCheckedChange={setSuperSeed} />
          </OptionRow>
        ) : null}
        {caps.prioritizeFirstLast ? (
          <OptionRow htmlFor={`${uid}-first-last`} label="First/last pieces" hint="Prioritize first and last pieces">
            <Switch id={`${uid}-first-last`} size="sm" checked={Boolean(firstLast)} onCheckedChange={setFirstLast} />
          </OptionRow>
        ) : null}
        <OptionRow htmlFor={`${uid}-private`} label="Private">
          <Switch id={`${uid}-private`} size="sm" checked={Boolean(torrent.private)} disabled />
        </OptionRow>
      </OptionGroup>

      <div className="col-span-full pt-4">
        <Button type="submit" size="sm">
          Apply
        </Button>
      </div>
    </form>
  );
}

// Plain groups with a heading, like the Status tab. In two columns the first
// two groups share the top row, so neither gets a divider above it.
function OptionGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid min-w-0 content-start gap-2 border-t py-4 first:border-t-0 first:pt-0 @min-[40rem]:nth-2:border-t-0 @min-[40rem]:nth-2:pt-0">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {children}
    </section>
  );
}

// Same fixed label column as the Status tab, so labels stay on one line.
function OptionRow({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  /** Longer name, shown as a tooltip on the label. */
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-7 min-w-0 grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-3">
      <Label
        htmlFor={htmlFor}
        title={hint}
        className="block min-w-0 truncate text-sm font-normal text-muted-foreground"
      >
        {label}
      </Label>
      <div className="flex min-w-0 items-center">{children}</div>
    </div>
  );
}

// Empty means unlimited (sent as −1), so the field shows "Unlimited" instead of
// a raw −1. The unit sits inside the field and only once there is a number.
function NumInput({
  id,
  value,
  onChange,
  suffix,
  unlimited,
  disabled,
  className,
  "aria-label": ariaLabel,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  unlimited?: boolean;
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}) {
  return (
    <div className={cn("relative w-full min-w-0 max-w-40", className)}>
      <Input
        id={id}
        value={value}
        aria-label={ariaLabel}
        title={unlimited ? "Leave empty for unlimited" : undefined}
        placeholder={unlimited ? "Unlimited" : undefined}
        disabled={disabled}
        inputMode="decimal"
        onChange={(e) => onChange(e.target.value)}
        className={cn("h-7 w-full min-w-0 tabular", suffix && "pr-12")}
      />
      {suffix && value.trim() ? (
        <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-xs text-muted-foreground">
          {suffix}
        </span>
      ) : null}
    </div>
  );
}
