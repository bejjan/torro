"use client";

import { useState } from "react";
import { ChevronLeft, Gauge, Library, Loader2, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/app/brand";
import { LoginArt } from "@/components/app/login-art";
import { ThemeToggle } from "@/components/app/theme-toggle";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  ADMIN_DEMO_DEFAULT_COUNT,
  ADMIN_DEMO_MAX_COUNT,
  type StoredAdminDemo,
  clampAdminDemoConfig,
  defaultStoredAdminDemo,
  getStoredAdminDemo,
  setStoredAdminDemo,
  setStoredDemoSession,
} from "@/lib/demo/admin-catalog";
import {
  type ClientKind,
  clientDisplayName,
  clientUsesUsername,
  getStoredClientKind,
  getStoredQbittorrentUrl,
  getStoredQbittorrentUsername,
  getStoredTlsInsecure,
  getStoredTransmissionUrl,
  getStoredTransmissionUsername,
  getStoredWebUrl,
  rpc,
  setStoredClientKind,
  setStoredQbittorrentUrl,
  setStoredQbittorrentUsername,
  setStoredTlsInsecure,
  setStoredTransmissionUrl,
  setStoredTransmissionUsername,
  setStoredWebUrl,
} from "@/lib/deluge/client";
import {
  DEFAULT_WEB_PORT,
  extractExplicitPort as extractDelugePort,
  normalizeDelugeWebUrl,
  stripExplicitPort,
} from "@/lib/deluge/web-url";
import {
  DEFAULT_QBITTORRENT_PORT,
  extractExplicitPort as extractQbittorrentPort,
  normalizeQbittorrentWebUrl,
  suggestedQbittorrentPort,
} from "@/lib/qbittorrent/url";
import {
  DEFAULT_TRANSMISSION_PORT,
  extractExplicitPort as extractTransmissionPort,
  normalizeTransmissionRpcUrl,
} from "@/lib/transmission/url";
import { cn } from "@/lib/utils";
import delugeIcon from "../../../public/clients/deluge.png";
import qbittorrentIcon from "../../../public/clients/qbittorrent.png";
import transmissionIcon from "../../../public/clients/transmission.png";

type LoginView = "connect" | "demo";
type DemoCatalog = "sample" | "loadtest";

const CLIENT_OPTIONS: { id: ClientKind; label: string; icon: { src: string } }[] = [
  { id: "deluge", label: "Deluge", icon: delugeIcon },
  { id: "transmission", label: "Transmission", icon: transmissionIcon },
  { id: "qbittorrent", label: "qBittorrent", icon: qbittorrentIcon },
];

function initialKind(): ClientKind {
  return typeof window === "undefined" ? "deluge" : getStoredClientKind();
}

function initialDelugeUrl(): string {
  return typeof window === "undefined" ? "" : stripExplicitPort(getStoredWebUrl());
}

function initialTransmissionUrl(): string {
  return typeof window === "undefined" ? "" : stripExplicitPort(getStoredTransmissionUrl());
}

function initialDelugePort(): string {
  return extractDelugePort(typeof window === "undefined" ? "" : getStoredWebUrl()) || String(DEFAULT_WEB_PORT);
}

function initialTransmissionPort(): string {
  return (
    extractTransmissionPort(typeof window === "undefined" ? "" : getStoredTransmissionUrl()) ||
    String(DEFAULT_TRANSMISSION_PORT)
  );
}

function initialQbittorrentUrl(): string {
  return typeof window === "undefined" ? "" : stripExplicitPort(getStoredQbittorrentUrl());
}

function initialQbittorrentPort(): string {
  return suggestedQbittorrentPort(typeof window === "undefined" ? "" : getStoredQbittorrentUrl());
}

function initialUsername(kind: ClientKind): string {
  if (typeof window === "undefined") return "";
  return kind === "qbittorrent" ? getStoredQbittorrentUsername() : getStoredTransmissionUsername();
}

function initialAdmin(): StoredAdminDemo {
  return typeof window === "undefined" ? defaultStoredAdminDemo() : getStoredAdminDemo();
}

function yieldToPaint(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => resolve());
      return;
    }
    setTimeout(resolve, 0);
  });
}

function extractTypedPort(kind: ClientKind, value: string): string | null {
  if (kind === "transmission") return extractTransmissionPort(value);
  if (kind === "qbittorrent") return extractQbittorrentPort(value);
  return extractDelugePort(value);
}

function defaultPortFor(kind: ClientKind): string {
  if (kind === "transmission") return String(DEFAULT_TRANSMISSION_PORT);
  if (kind === "qbittorrent") return String(DEFAULT_QBITTORRENT_PORT);
  return String(DEFAULT_WEB_PORT);
}

function submitFormOnInputEnter(event: React.KeyboardEvent<HTMLFormElement>, busy: boolean) {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
  if (!(event.target instanceof HTMLInputElement)) return;
  event.preventDefault();
  if (!busy) event.currentTarget.requestSubmit();
}

/** Taller inputs than the app's dense default, for the sign-in form. */
const FIELD_CLASS = "h-10 rounded-xl px-3";

const OPTION_SELECTED =
  "border-primary bg-primary/[0.06] ring-1 ring-primary dark:bg-primary/[0.12]";
const OPTION_IDLE = "border-border hover:border-foreground/20 hover:bg-muted/40";

function optionRowClass(selected: boolean, align: "center" | "start" = "center") {
  return cn(
    "flex w-full cursor-pointer gap-3 rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,box-shadow]",
    align === "start" ? "items-start" : "items-center",
    "outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    selected ? OPTION_SELECTED : OPTION_IDLE
  );
}

function optionTileClass(selected: boolean) {
  return cn(
    "flex w-full min-w-0 cursor-pointer flex-col items-center gap-2 rounded-xl border px-2 pt-3 pb-2.5 text-center transition-[background-color,border-color,box-shadow]",
    "outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
    selected ? OPTION_SELECTED : OPTION_IDLE
  );
}

function CatalogIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
      <Icon className="size-4" />
    </span>
  );
}

function OptionGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  layout = "stack",
}: {
  label: string;
  value: T;
  options: { id: T; align?: "center" | "start"; children: React.ReactNode }[];
  onChange: (next: T) => void;
  layout?: "stack" | "tiles";
}) {
  const ids = options.map((option) => option.id);

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const index = ids.indexOf(value);
    if (index < 0) return;
    let next = -1;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (index + 1) % ids.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      next = (index - 1 + ids.length) % ids.length;
    }
    if (next < 0) return;
    event.preventDefault();
    onChange(ids[next]);
    // Roving focus: follow the selection instead of staying on the old option.
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div className="grid min-w-0 gap-2">
      <Label>{label}</Label>
      <div
        role="radiogroup"
        aria-label={label}
        className={layout === "tiles" ? "grid grid-cols-3 gap-2" : "grid gap-2"}
        onKeyDown={onKeyDown}
      >
        {options.map((option) => {
          const selected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              className={
                layout === "tiles" ? optionTileClass(selected) : optionRowClass(selected, option.align)
              }
              onClick={() => onChange(option.id)}
            >
              {option.children}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ClientPicker({
  kind,
  onChange,
}: {
  kind: ClientKind;
  onChange: (next: ClientKind) => void;
}) {
  return (
    <OptionGroup
      label="Client"
      value={kind}
      onChange={onChange}
      layout="tiles"
      options={CLIENT_OPTIONS.map((option) => ({
        id: option.id,
        children: (
          <>
            <img
              src={option.icon.src}
              alt=""
              width={36}
              height={36}
              className="size-9 object-contain"
            />
            <span className="text-center text-xs font-medium leading-tight">{option.label}</span>
          </>
        ),
      }))}
    />
  );
}

/**
 * Uncontrolled on purpose: the value is read from the form on submit, so a
 * password manager's fill counts even when it fires no change event.
 */
function PasswordField({ kind, autoFocus }: { kind: ClientKind; autoFocus: boolean }) {
  return (
    <div className="grid min-w-0 gap-2">
      <Label htmlFor="daemon-password">Password</Label>
      <Input
        id="daemon-password"
        name="password"
        key={`password-${kind}`}
        type="password"
        autoComplete="current-password"
        autoFocus={autoFocus}
        className={cn(FIELD_CLASS, "min-w-0")}
      />
    </div>
  );
}

export function LoginScreen({ onLoggedIn }: { onLoggedIn: () => void }) {
  const [view, setView] = useState<LoginView>("connect");
  const [kind, setKind] = useState<ClientKind>(initialKind);
  const [delugeUrl, setDelugeUrl] = useState(initialDelugeUrl);
  const [delugePort, setDelugePort] = useState(initialDelugePort);
  const [txUrl, setTxUrl] = useState(initialTransmissionUrl);
  const [txPort, setTxPort] = useState(initialTransmissionPort);
  const [qbUrl, setQbUrl] = useState(initialQbittorrentUrl);
  const [qbPort, setQbPort] = useState(initialQbittorrentPort);
  const [username, setUsername] = useState(() => initialUsername(initialKind()));
  // The password field is re-created when the client changes. It takes focus
  // when the form first appears, but not when the user is moving through the
  // client picker, which would pull focus out of it.
  const [focusPassword, setFocusPassword] = useState(true);
  const [tlsInsecure, setTlsInsecure] = useState(
    () => typeof window !== "undefined" && getStoredTlsInsecure()
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [admin, setAdmin] = useState<StoredAdminDemo>(initialAdmin);
  const [demoCatalog, setDemoCatalog] = useState<DemoCatalog>(() =>
    initialAdmin().enabled ? "loadtest" : "sample"
  );

  function persistAdmin(next: StoredAdminDemo) {
    const clamped = { ...clampAdminDemoConfig(next), open: Boolean(next.open) };
    setAdmin(clamped);
    setStoredAdminDemo(clamped);
  }

  const url = kind === "transmission" ? txUrl : kind === "qbittorrent" ? qbUrl : delugeUrl;
  const port = kind === "transmission" ? txPort : kind === "qbittorrent" ? qbPort : delugePort;

  function onKindChange(next: ClientKind) {
    setKind(next);
    setStoredClientKind(next);
    setUsername(initialUsername(next));
    setFocusPassword(false);
    setError(null);
  }

  function setUrlValue(next: string) {
    if (kind === "transmission") setTxUrl(next);
    else if (kind === "qbittorrent") setQbUrl(next);
    else setDelugeUrl(next);
  }

  function setPortValue(next: string) {
    if (kind === "transmission") setTxPort(next);
    else if (kind === "qbittorrent") setQbPort(next);
    else setDelugePort(next);
  }

  function onUrlChange(next: string) {
    setUrlValue(next);
  }

  function onUrlBlur() {
    const typedPort = extractTypedPort(kind, url);
    if (!typedPort) return;
    setPortValue(typedPort);
    setUrlValue(stripExplicitPort(url));
  }

  function onPortChange(next: string) {
    setPortValue(next);
  }

  async function finishLogin(opts: {
    target: string;
    demo: boolean;
    adminNext: StoredAdminDemo;
    passwordValue: string;
    usernameValue?: string;
  }) {
    const loginUsername = opts.usernameValue ?? username;
    setStoredClientKind(kind);
    setStoredTlsInsecure(tlsInsecure);
    persistAdmin(opts.adminNext);
    // Demo must reach the demo backend even when a real server URL is saved.
    setStoredDemoSession(opts.demo);
    if (!opts.demo) {
      if (kind === "transmission") {
        setStoredTransmissionUrl(opts.target);
        setStoredTransmissionUsername(loginUsername);
      } else if (kind === "qbittorrent") {
        setStoredQbittorrentUrl(opts.target);
        setStoredQbittorrentUsername(loginUsername);
      } else {
        setStoredWebUrl(opts.target);
      }
    } else if (kind === "transmission") {
      setStoredTransmissionUsername(loginUsername);
    } else if (kind === "qbittorrent") {
      setStoredQbittorrentUsername(loginUsername);
    }
    try {
      if (opts.adminNext.enabled) await yieldToPaint();
      const ok = await rpc<boolean>("auth.login", [opts.passwordValue]);
      if (!ok) {
        setError(clientUsesUsername(kind) ? "Incorrect username or password." : "Incorrect password.");
        return;
      }
      toast.success(
        opts.adminNext.enabled
          ? `Signed in to demo (${opts.adminNext.count.toLocaleString()} torrents)`
          : opts.demo
            ? "Signed in to demo"
            : "Signed in"
      );
      onLoggedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }

  async function onConnectSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    // Password managers write the DOM value without a React change event.
    const passwordValue = String(data.get("password") ?? "");
    const usernameValue = clientUsesUsername(kind)
      ? String(data.get("username") ?? username)
      : username;
    setBusy(true);
    setError(null);
    const typedPort = extractTypedPort(kind, url);
    if (typedPort) setPortValue(typedPort);
    const host = stripExplicitPort(url);
    setUrlValue(host);
    const usePort = typedPort || port.trim() || defaultPortFor(kind);
    let target = host.trim();
    if (!target) {
      setError("Enter a Web URL.");
      setBusy(false);
      return;
    }
    try {
      target =
        kind === "transmission"
          ? normalizeTransmissionRpcUrl(target, usePort)
          : kind === "qbittorrent"
            ? normalizeQbittorrentWebUrl(target, usePort)
            : normalizeDelugeWebUrl(target, usePort);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Invalid ${clientDisplayName(kind)} URL`);
      setBusy(false);
      return;
    }
    await finishLogin({
      target,
      demo: false,
      adminNext: { ...admin, enabled: false },
      passwordValue,
      usernameValue,
    });
  }

  async function onDemoSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const loadtest = demoCatalog === "loadtest";
    const adminNext: StoredAdminDemo = {
      ...clampAdminDemoConfig({ ...admin, enabled: loadtest }),
      open: false,
    };
    await finishLogin({
      target: "",
      demo: true,
      adminNext,
      // The demo backends' fixed password, never what was typed on the sign-in form.
      passwordValue: "deluge",
    });
  }

  function openDemo() {
    setError(null);
    setView("demo");
  }

  return (
    <div className="relative grid min-h-svh min-w-0 bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <main className="relative flex min-w-0 flex-col px-5 py-5 sm:px-8 lg:px-12 lg:py-8">
        <header className="flex min-w-0 items-center justify-between gap-3">
          <Brand markClassName="size-8" wordmarkClassName="text-lg" />
          <ThemeToggle />
        </header>
        <div className="mx-auto my-auto flex w-full min-w-0 max-w-[25rem] flex-col gap-7 py-10">
          <div className="grid min-w-0 gap-1.5">
            {view === "demo" ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mb-2 -ml-2 w-fit text-muted-foreground"
                onClick={() => {
                  setError(null);
                  setFocusPassword(true);
                  setView("connect");
                }}
              >
                <ChevronLeft />
                Back
              </Button>
            ) : null}
            <h1 className="font-heading text-3xl font-semibold tracking-tight">
              {view === "demo" ? "Demo mode" : "Sign in"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {view === "demo"
                ? "Try torro with a built-in catalog. No server needed."
                : `Connect to your ${clientDisplayName(kind)} server.`}
            </p>
          </div>
          {view === "demo" ? (
            <form
              className="flex min-w-0 flex-col gap-5"
              onSubmit={onDemoSubmit}
              onKeyDown={(event) => submitFormOnInputEnter(event, busy)}
            >
              <ClientPicker kind={kind} onChange={onKindChange} />
              <OptionGroup
                label="Catalog"
                value={demoCatalog}
                onChange={setDemoCatalog}
                options={[
                  {
                    id: "sample",
                    align: "start",
                    children: (
                      <>
                        <CatalogIcon icon={Library} />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">Sample library</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            Built-in handful of torrents. No daemon.
                          </span>
                        </span>
                      </>
                    ),
                  },
                  {
                    id: "loadtest",
                    align: "start",
                    children: (
                      <>
                        <CatalogIcon icon={Gauge} />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium">Load test</span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            Generated catalog. Default {ADMIN_DEMO_DEFAULT_COUNT.toLocaleString()}{" "}
                            torrents, up to {ADMIN_DEMO_MAX_COUNT.toLocaleString()}.
                          </span>
                        </span>
                      </>
                    ),
                  },
                ]}
              />
              {demoCatalog === "loadtest" ? (
                <DemoLoadtestFields admin={admin} onChange={persistAdmin} />
              ) : null}
              {error ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <Button type="submit" disabled={busy} className="h-10 w-full">
                {busy ? <Loader2 className="animate-spin" /> : null}
                {busy
                  ? demoCatalog === "loadtest"
                    ? `Generating ${admin.count.toLocaleString()} torrents…`
                    : "Starting demo…"
                  : "Start demo"}
              </Button>
            </form>
          ) : (
            <form
              className="relative flex min-w-0 flex-col gap-5"
              method="post"
              onSubmit={onConnectSubmit}
              onKeyDown={(event) => submitFormOnInputEnter(event, busy)}
            >
              <ClientPicker kind={kind} onChange={onKindChange} />
              <div className="grid min-w-0 gap-2">
                <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-end gap-2.5">
                  <Label htmlFor="daemon-url">Web URL</Label>
                  <Label htmlFor="daemon-port">Port</Label>
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-2.5">
                  <Input
                    id="daemon-url"
                    name="url"
                    placeholder={kind === "deluge" ? "http://192.168.1.10" : "http://127.0.0.1"}
                    value={url}
                    onChange={(e) => onUrlChange(e.target.value)}
                    onBlur={onUrlBlur}
                    autoComplete="url"
                    inputMode="url"
                    className={cn(FIELD_CLASS, "min-w-0")}
                  />
                  <Input
                    id="daemon-port"
                    placeholder={defaultPortFor(kind)}
                    value={port}
                    onChange={(e) => onPortChange(e.target.value)}
                    name="port"
                    inputMode="numeric"
                    aria-label={`${clientDisplayName(kind)} port`}
                    className={FIELD_CLASS}
                  />
                </div>
              </div>
              {clientUsesUsername(kind) ? (
                <div className="grid grid-cols-2 items-end gap-2.5">
                  <div className="grid min-w-0 gap-2">
                    <Label htmlFor="daemon-username">Username</Label>
                    <Input
                      id="daemon-username"
                      name="username"
                      key={`user-${kind}`}
                      defaultValue={initialUsername(kind)}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      className={cn(FIELD_CLASS, "min-w-0")}
                    />
                  </div>
                  <PasswordField kind={kind} autoFocus={focusPassword} />
                </div>
              ) : (
                <div className="grid gap-2">
                  {/*
                    Deluge has no account name, but password managers still look
                    for one. Without a username field here, Apple's iCloud
                    Passwords takes the Port box as the username and lists only
                    entries whose user name starts with "8112", i.e. none.
                    The field must stay empty: managers filter their list by
                    its value, so a preset name hides entries saved without one.
                  */}
                  <input
                    id="daemon-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    tabIndex={-1}
                    aria-hidden="true"
                    className="pointer-events-none absolute start-0 top-0 -z-10 h-px w-px overflow-hidden border-0 p-0"
                  />
                  <PasswordField kind={kind} autoFocus={focusPassword} />
                </div>
              )}
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 text-sm leading-snug transition-colors hover:bg-muted/40">
                <span className="grid gap-0.5">
                  <span className="font-medium">Allow self-signed TLS</span>
                  <span className="text-xs text-muted-foreground">
                    For servers with their own certificate.
                  </span>
                </span>
                <Switch
                  checked={tlsInsecure}
                  onCheckedChange={(v) => setTlsInsecure(v === true)}
                />
              </label>
              {error ? (
                <Alert variant="destructive" className="rounded-xl">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : null}
              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="h-10 min-w-0 flex-1"
                  onClick={openDemo}
                >
                  Demo mode
                </Button>
                <Button type="submit" disabled={busy} className="h-10 min-w-0 flex-1">
                  {busy ? <Loader2 className="animate-spin" /> : null}
                  {busy ? "Signing in…" : "Sign in"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </main>
      <aside className="relative hidden p-3 lg:sticky lg:top-0 lg:order-first lg:block lg:h-svh">
        <div className="relative h-full overflow-hidden rounded-[1.75rem] ring-1 ring-foreground/5">
          <LoginArt />
        </div>
      </aside>
    </div>
  );
}

function DemoLoadtestFields({
  admin,
  onChange,
}: {
  admin: StoredAdminDemo;
  onChange: (next: StoredAdminDemo) => void;
}) {
  function patch(partial: Partial<StoredAdminDemo>) {
    onChange({ ...admin, ...partial });
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl bg-muted/50 p-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="grid gap-1">
          <Label htmlFor="admin-torrent-count" className="text-xs text-muted-foreground">
            Torrent count
          </Label>
          <Input
            id="admin-torrent-count"
            type="number"
            min={1}
            max={ADMIN_DEMO_MAX_COUNT}
            value={admin.count}
            onChange={(e) => patch({ count: Number(e.target.value) })}
            inputMode="numeric"
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="admin-rng-seed" className="text-xs text-muted-foreground">
            RNG seed
          </Label>
          <Input
            id="admin-rng-seed"
            type="number"
            value={admin.seed}
            onChange={(e) => patch({ seed: Number(e.target.value) })}
            inputMode="numeric"
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <div className="grid gap-1">
          <Label htmlFor="admin-seeding" className="text-xs text-muted-foreground">
            Seeding %
          </Label>
          <Input
            id="admin-seeding"
            type="number"
            min={0}
            max={100}
            value={admin.seedingPct}
            onChange={(e) => patch({ seedingPct: Number(e.target.value) })}
            inputMode="numeric"
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="admin-downloading" className="text-xs text-muted-foreground">
            Downloading %
          </Label>
          <Input
            id="admin-downloading"
            type="number"
            min={0}
            max={100}
            value={admin.downloadingPct}
            onChange={(e) => patch({ downloadingPct: Number(e.target.value) })}
            inputMode="numeric"
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="admin-paused" className="text-xs text-muted-foreground">
            Paused %
          </Label>
          <Input
            id="admin-paused"
            type="number"
            min={0}
            max={100}
            value={admin.pausedPct}
            onChange={(e) => patch({ pausedPct: Number(e.target.value) })}
            inputMode="numeric"
          />
        </div>
      </div>
      <p className="text-[11px] leading-snug text-muted-foreground">
        Leftover percent becomes checking, queued, and error. Same seed rebuilds the same catalog
        after reload.
      </p>
    </div>
  );
}
