// Retakes the README screenshots from a running torro (default http://127.0.0.1:43123,
// or TORRO_URL) using the built-in demo, so no daemon is needed:
//
//   npm run dev                                   # in one terminal
//   node scripts/capture-readme-screenshots.mjs   # in another
//
// Uses the installed Google Chrome through Playwright. Light theme, 1440x900 at 2x.
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "docs", "screenshots");
const url = process.env.TORRO_URL ?? "http://127.0.0.1:43123";

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: "light",
});
await context.addInitScript(() => {
  localStorage.setItem("theme", "light");
});

const page = await context.newPage();
page.setDefaultTimeout(20_000);

const written = [];
async function shot(name, options = {}) {
  const path = join(outDir, name);
  await page.screenshot({ path, type: "png", animations: "disabled", ...options });
  written.push(name);
}

/** Park the pointer where it cannot trigger a hover card or a tooltip. */
async function parkPointer() {
  await page.mouse.move(1430, 890);
  await page.waitForTimeout(400);
}

await page.goto(url, { waitUntil: "networkidle" });
await page.locator("html").evaluate((el) => el.classList.remove("dark"));
await page.addStyleTag({
  // The dev overlay, and the selection snackbar the selected dashboard row would show.
  content:
    'nextjs-portal, [data-nextjs-dev-overlay], [data-slot="list-summary"] { display: none !important; }',
});

// Sign-in screen, then into the sample demo. A fresh browser context is never signed in.
await page.locator("#daemon-password").waitFor();
// The whole split screen, once the illustration's first slide (the torro logo) has flipped in.
await page.waitForTimeout(2500);
await shot("sign-in.png");

await page.getByRole("button", { name: "Demo mode" }).click();
await page.getByText("Sample library").click();
await page.getByRole("button", { name: "Start demo" }).click();

const rows = page.locator("tr[data-torrent-id]");
/** A row's Name cell: after the checkbox and # columns. */
const nameCell = (row) => row.locator("td").nth(2);
await rows.first().waitFor();
await page.getByText("Signed in to demo").waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
await page.waitForTimeout(1200);

// Dashboard: one row selected, details pane docked.
await nameCell(rows.first()).click();
await parkPointer();
await page.waitForTimeout(800);
await shot("dashboard.png");

// Hover card: rest the pointer on a name and wait for the card.
await nameCell(rows.nth(2)).hover({ position: { x: 120, y: 14 } });
await page.locator('[data-slot="torrent-hover-card"][data-open]').waitFor();
await page.waitForTimeout(300);
await shot("hover-card.png", { clip: { x: 0, y: 0, width: 1016, height: 470 } });
await parkPointer();

// Inspector: double-click a row.
await nameCell(rows.first()).dblclick();
const closeInspector = page.getByRole("button", { name: "Close inspector" });
await closeInspector.waitFor();
await parkPointer();
await shot("inspector.png");
await closeInspector.click();
await page.waitForTimeout(400);

// Settings, from the sidebar.
await page.getByRole("button", { name: "Settings…" }).click();
await page.getByRole("heading", { name: "Settings" }).waitFor();
await parkPointer();
await page.waitForTimeout(400);
await shot("settings.png");
await page.keyboard.press("Escape");
await page.waitForTimeout(400);

// Add torrents: a .torrent file, so the dialog shows its file list (the demo reads any file).
await page.locator("#add-torrent-file").setInputFiles({
  // A name the sample library does not have (the demo refuses one already in the session).
  name: "Andor.S02.2160p.DSNP.WEB-DL.DDP5.1.Atmos.DV.HDR.H.265.torrent",
  mimeType: "application/x-bittorrent",
  buffer: Buffer.from("d8:announce0:e"),
});
await page.getByText("Add torrents").waitFor();
await page.getByText(/\d+ files? ·/).waitFor();
await page.waitForTimeout(800);
await parkPointer();
await shot("add-torrent.png");

await browser.close();
console.log(`Wrote ${written.length} screenshots to ${outDir}:`, written.join(", "));
