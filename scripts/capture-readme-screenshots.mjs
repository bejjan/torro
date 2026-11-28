// Retakes the README screenshots from a running torro (default http://127.0.0.1:43123)
// using the built-in demo, so no daemon is needed:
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
  content: "nextjs-portal, [data-nextjs-dev-overlay] { display: none !important; }",
});

// Sign-in screen, then into the sample demo. A fresh browser context is never signed in.
await page.locator("#daemon-password").waitFor();
await page.waitForTimeout(400);
await shot("sign-in.png", { clip: { x: 480, y: 190, width: 480, height: 530 } });

await page.getByRole("button", { name: "Demo mode" }).click();
await page.getByText("Sample library").click();
await page.getByRole("button", { name: "Start demo" }).click();

const rows = page.locator("tr[data-torrent-id]");
await rows.first().waitFor();
await page.getByText("Signed in to demo").waitFor({ state: "hidden", timeout: 10_000 }).catch(() => {});
await page.waitForTimeout(1200);

// Dashboard: one row selected, details pane docked.
await rows.first().locator("td[data-torrent-hover]").click();
await parkPointer();
await page.waitForTimeout(800);
await shot("dashboard.png");

// Hover card: rest the pointer on a name and wait for the card.
await rows.nth(2).locator("td[data-torrent-hover]").hover({ position: { x: 120, y: 14 } });
await page.locator('[data-slot="torrent-hover-card"][data-open]').waitFor();
await page.waitForTimeout(300);
await shot("hover-card.png", { clip: { x: 0, y: 0, width: 1016, height: 470 } });
await parkPointer();

// Inspector: double-click a row.
await rows.first().locator("td[data-torrent-hover]").dblclick();
const closeInspector = page.getByRole("button", { name: "Close inspector" });
await closeInspector.waitFor();
await parkPointer();
await shot("inspector.png");
await closeInspector.click();
await page.waitForTimeout(400);

// Preferences, from the menu.
await page.getByRole("button", { name: "Menu" }).click();
await page.getByRole("menuitem", { name: /Preferences/ }).click();
await page.getByRole("heading", { name: "Preferences" }).waitFor();
await parkPointer();
await page.waitForTimeout(400);
await shot("preferences.png");

await browser.close();
console.log(`Wrote ${written.length} screenshots to ${outDir}:`, written.join(", "));
