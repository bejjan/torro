# torro

<p align="center">
  <img src="public/logo.svg" width="72" height="72" alt="torro" />
</p>

A modern web UI for [Deluge](https://www.deluge-torrent.org/), [Transmission](https://transmissionbt.com/), and [qBittorrent](https://www.qbittorrent.org/). It talks to `deluge-web` over JSON-RPC, Transmission RPC (`POST /transmission/rpc`), or the qBittorrent Web API (`/api/v2`), or runs a built-in demo backend so you can explore the client without a daemon.

<p align="center">
  <img src="docs/screenshots/dashboard.png" alt="torro torrent dashboard with filters, progress, and live speeds" />
</p>

Licensed under [GPL-3.0](./LICENSE).

## Features

- One layout for all three clients: a sidebar with search, add actions, settings and filters; the torrent table; and a details pane
- The logo opens the app menu: About, Connection Manager, theme, and sign out
- Finder-style list selection (click, Shift-click, keyboard) and a double-click inspector dialog
- Hover card on a torrent row with the full name and quick actions: pause or resume, recheck, remove
- On wide windows the Name column takes the spare width
- Row menu for pause / resume / remove / queue / move / recheck
- Details pane docks at the bottom or the right; columns can be shown, hidden, reordered, and resized
- Add by `.torrent` file (picker, or drag and drop anywhere in the window), magnet link, or URL, from one add button that remembers your usual source
- Download-folder fields remember the folders you have used and search them as you type
- Translucent sidebar: when the list is scrolled sideways, rows show through it, blurred
- Activity monitor in the sidebar: live rates and a chart with a hover readout; drag its edge taller for totals, connections, free space, and the external IP
- Tab favicon shows download progress
- Browser notification when a torrent finishes
- Keyboard shortcuts: ⌘F / Ctrl+F to search, ⌘D / Ctrl+D to add a torrent, Escape to clear the selection
- Connection screen: choose **Deluge**, **Transmission**, or **qBittorrent**, then URL and credentials; the form works with browser password managers
- Connection Manager for Deluge `deluge-web` hosts (Deluge only)
- Deluge preferences and plugin surfaces (Label, Scheduler, Extractor, Execute, Notifications, Blocklist, AutoAdd, ltConfig)
- Transmission preferences subset via `session-get` / `session-set` (directories, speed, queue, peers, network)
- qBittorrent preferences subset via Web API `app/preferences` (directories, speed, queue, peers, network)
- Built-in demo and load-test backends, so everything above can be tried without a daemon
- Desktop and mobile (sidebar and details as sheets)

## Screenshots

Light-mode desktop views of the current UI, taken in demo mode. To retake them, run `node scripts/capture-readme-screenshots.mjs` while the dev server is up (set `TORRO_URL` if it is not on `http://127.0.0.1:43123`).

### Sign in

Pick a client, enter its address, and sign in, or start the demo.

<p align="center">
  <img src="docs/screenshots/sign-in.png" alt="torro sign-in screen: the torro logo drawn in red cells on the left, and the sign-in form with the Deluge, Transmission and qBittorrent choices on the right" />
</p>

### Hover card

Rest the pointer on a row for the full name and the most-used actions.

<p align="center">
  <img src="docs/screenshots/hover-card.png" alt="torro hover card on a torrent row with pause, recheck and remove buttons" />
</p>

### Add torrents

Add a file, a magnet link, or a URL from the sidebar's add button (File by default; the arrow beside it picks another source, which then becomes the default), or drop `.torrent` files anywhere. Each queued torrent gets its own download folder, file priorities, and options before it is added.

<p align="center">
  <img src="docs/screenshots/add-torrent.png" alt="torro add torrents dialog with a queued torrent, its download location and file list" />
</p>

### Inspector

Double-click a row for the centered inspector, with pause or resume and a menu of further actions beside the title. The docked details pane stays a pane.

<p align="center">
  <img src="docs/screenshots/inspector.png" alt="torro torrent inspector dialog" />
</p>

### Settings

Deluge, Transmission, and qBittorrent settings in one dialog, opened from the sidebar.

<p align="center">
  <img src="docs/screenshots/settings.png" alt="torro settings dialog" />
</p>

## Demo mode

On the connection screen, click **Demo mode**, pick the client type, keep **Sample library** selected, and click **Start demo**. No URL or password is needed.

- **Deluge** demo mocks `deluge-web` JSON-RPC.
- **Transmission** demo mocks Transmission RPC 16+ (including labels).
- **qBittorrent** demo mocks Web API v2 (including categories as labels).

Demo mode keeps an in-memory session (survives Next.js hot reload) and simulates live download progress.

## Load test

On the connection screen, click **Demo mode**, pick Deluge, Transmission, or qBittorrent, and choose **Load test** instead of **Sample library**. Set **Torrent count** (default 2000, max 10 000), and optionally the **RNG seed** and the share of torrents that are seeding, downloading, or paused; the remainder become checking, queued, and error. Click **Start demo**. No daemon is contacted.

This builds a separate in-memory catalog (stable if you keep the RNG seed) so the real table, sidebar filters, details pane, and polling run against thousands of torrents. 10 000 rows will be slow. Settings persist in `localStorage` under `torro:admin-demo`.

## Connecting

### Deluge

1. Choose **Deluge**.
2. Enter the **Web URL** and **Port**, for example `http://192.168.1.10` and `8112`. A port typed into the URL moves to the Port field. A hostname without `http://` is treated as HTTP; a missing port defaults to `8112`.
3. Sign in with the **Deluge Web password** (same as the official web UI). There is no username on this screen.
4. After login, use **Connection Manager** if the daemon needs a username/password (daemon port is typically `58846`).
5. For HTTPS with a self-signed certificate, tick **Allow self-signed TLS** or set `DELUGE_TLS_INSECURE=1`.

You can also set `DELUGE_WEB_URL` in `.env.local` instead of the login field.

### Transmission

1. Choose **Transmission**.
2. Enter the **RPC URL** and **Port**, for example `http://127.0.0.1` and `9091`, or paste `http://host:9091/transmission/rpc`. A missing port defaults to `9091`; a missing path becomes `/transmission/rpc`.
3. Enter **username** (optional) and **password**. Transmission RPC commonly uses HTTP basic auth.
4. For HTTPS with a self-signed certificate, tick **Allow self-signed TLS** or set `TRANSMISSION_TLS_INSECURE=1`.

You can also set `TRANSMISSION_RPC_URL` in `.env.local`.

### qBittorrent

1. Choose **qBittorrent**.
2. Enter the **Web UI URL** and **Port**, for example `http://127.0.0.1` and `8080`. A missing port defaults to `8080`. A trailing `/api/v2` is stripped.
3. Enter **username** (often `admin`) and **password**.
4. For HTTPS with a self-signed certificate, tick **Allow self-signed TLS** or set `QBITTORRENT_TLS_INSECURE=1`.

You can also set `QBITTORRENT_WEB_URL` in `.env.local`.

### Password managers

The sign-in form is an ordinary form, so a browser's password manager, or Apple's iCloud Passwords extension, can save and fill it. Deluge has no user name: an entry saved with or without one is offered.

torro never talks to the daemon from the browser. Next.js proxies Deluge at `/api/json` and `/api/upload`, Transmission at `/api/json` (Deluge-shaped facade), `/api/transmission`, and `/api/transmission/upload`, and qBittorrent at `/api/json` (Deluge-shaped facade over Web API v2).

## Environment

Copy `.env.example` to `.env.local`:

| Variable | Purpose |
| --- | --- |
| `DELUGE_WEB_URL` | Base URL of `deluge-web` (protocol + host + port, no trailing slash) |
| `DELUGE_DEMO` | Set to `1` to force the in-memory Deluge demo backend |
| `DELUGE_TLS_INSECURE` | Set to `1` to skip TLS verification when proxying to Deluge |
| `TRANSMISSION_RPC_URL` | Transmission RPC URL (e.g. `http://127.0.0.1:9091/transmission/rpc`) |
| `TRANSMISSION_DEMO` | Set to `1` to force the in-memory Transmission demo backend |
| `TRANSMISSION_TLS_INSECURE` | Set to `1` to skip TLS verification when proxying to Transmission |
| `QBITTORRENT_WEB_URL` | qBittorrent Web UI URL (e.g. `http://127.0.0.1:8080`) |
| `QBITTORRENT_DEMO` | Set to `1` to force the in-memory qBittorrent demo backend |
| `QBITTORRENT_TLS_INSECURE` | Set to `1` to skip TLS verification when proxying to qBittorrent |

You can also override the URL per browser via the login form (`X-Deluge-URL`, `X-Transmission-URL`, or `X-QBittorrent-URL`). Private/LAN addresses are allowed — that is how this app reaches a NAS.

## Develop

```bash
npm install
npm run dev
```

The app listens on [http://127.0.0.1:43123](http://127.0.0.1:43123).

```bash
npm run build
npm start
npm run lint
npm test
npx tsc --noEmit
```

`npm test` runs every `src/**/*.test.ts` with Node's test runner. The build uses Next.js standalone output; to run it outside `npm start`, for example in a container, use `node .next/standalone/server.js`.

API routes:

- `POST /api/json` — Deluge JSON-RPC proxy to `deluge-web` `/json`, or a Deluge-shaped facade over Transmission RPC / qBittorrent Web API / demo
- `POST /api/upload` — torrent file upload proxy (`deluge-web` `/upload`, Transmission or qBittorrent metainfo)
- `POST /api/transmission` — classic Transmission RPC proxy (`X-Transmission-Session-Id` handshake on 409)
- `POST /api/transmission/upload` — store `.torrent` metainfo for `torrent-add`

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI).
