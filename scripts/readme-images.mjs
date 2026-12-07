// Renders the README images (assets/readme/*.png) with the built package in headless Chromium.
// Every tile is a real QR code. Run: npm run build && npm run readme:images
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";

const root = resolve(import.meta.dirname, "..");
const out = join(root, "assets/readme");
mkdirSync(out, { recursive: true });

function chromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || join(process.env.LOCALAPPDATA || join(process.env.HOME || "", ".cache"), "ms-playwright");
  if (!existsSync(cache)) return undefined;
  for (const d of readdirSync(cache).filter((n) => /^chromium-\d+$/.test(n)).sort().reverse()) {
    for (const rel of ["chrome-win64/chrome.exe", "chrome-linux64/chrome", "chrome-linux/chrome", "chrome-mac/Chromium.app/Contents/MacOS/Chromium"]) {
      if (existsSync(join(cache, d, rel))) return join(cache, d, rel);
    }
  }
  return undefined;
}

const browser = await chromium.launch({ executablePath: chromePath() });
const page = await browser.newPage({ viewport: { width: 1000, height: 800 }, deviceScaleFactor: 1 });
await page.setContent(`<!doctype html><html><head><style>
  body { margin: 0; font-family: system-ui, "Segoe UI", sans-serif; background: #fff; color: #111827; }
  .grid { display: grid; grid-template-columns: repeat(var(--cols), 150px); gap: 14px; padding: 18px; background: #fff; width: max-content; }
  .tile { text-align: center; font-size: 12px; }
  .tile code { display: block; margin-top: 4px; font-size: 12px; color: #374151; }
  .tile svg { display: block; width: 150px; height: 150px; }
  .std code { color: #6b7280; }
</style></head><body></body></html>`);
await page.addScriptTag({ path: join(root, "dist/qr-shape-studio.iife.js") });

/** Renders one grid of tiles and screenshots it. */
async function grid(file, cols, tiles) {
  await page.evaluate(
    async ([cols, tiles]) => {
      const { QRShapeStudio } = window.QRShapeStudioLib;
      document.body.innerHTML = "";
      const g = document.createElement("div");
      g.className = "grid";
      g.style.setProperty("--cols", cols);
      document.body.appendChild(g);
      for (const t of tiles) {
        const tile = document.createElement("div");
        tile.className = "tile" + (t.std ? " std" : "");
        const box = document.createElement("div");
        tile.appendChild(box);
        const label = document.createElement("code");
        label.textContent = t.label;
        tile.appendChild(label);
        g.appendChild(tile);
        const qr = new QRShapeStudio({ type: "svg", width: 150, height: 150, margin: 6, data: "https://qrcodechamp.com", qrOptions: { errorCorrectionLevel: "M" }, ...t.options });
        qr.append(box);
        await qr.getRawData("svg"); // wait for the drawing to finish
      }
    },
    [cols, tiles]
  );
  await page.locator(".grid").screenshot({ path: join(out, file) });
  console.log("wrote", file);
}

const shapes = await page.evaluate(() => window.QRShapeStudioLib.getAvailableShapes());
const of = (cat, src) => shapes.filter((s) => s.category === cat && (src ? s.source === src : s.source !== "qr-code-styling"));

await grid("dots.png", 6, of("dot").map((s) => ({ label: s.name, options: { dotsOptions: { type: s.name, color: "#111827" } } })));
await grid("dots-standard.png", 6, of("dot", "qr-code-styling").map((s) => ({ std: true, label: s.name, options: { dotsOptions: { type: s.name, color: "#111827" } } })));
await grid("frames.png", 4, of("cornerSquare").map((s) => ({ label: s.name, options: { cornersSquareOptions: { type: s.name, color: "#1d4ed8" } } })));
await grid("centres.png", 4, of("cornerDot").map((s) => ({ label: s.name, options: { cornersSquareOptions: { type: "rounded-square" }, cornersDotOptions: { type: s.name, color: "#be123c" } } })));

const LOGO =
  "data:image/svg+xml;base64," +
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect width="100" height="100" rx="22" fill="#2563eb"/><path d="M30 52l14 14 26-30" stroke="#fff" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`).toString("base64");
const grad = (a, b, type = "linear") => ({ type, rotation: 0.8, colorStops: [{ offset: 0, color: a }, { offset: 1, color: b }] });
await grid("hero.png", 6, [
  { label: "heart + shield", options: { dotsOptions: { type: "heart", gradient: grad("#be123c", "#7c3aed") }, cornersSquareOptions: { type: "shield", color: "#7c3aed" }, cornersDotOptions: { type: "heart", color: "#be123c" } } },
  { label: "hexagon + logo", options: { image: LOGO, qrOptions: { errorCorrectionLevel: "H" }, imageOptions: { imageSize: 0.35, margin: 2 }, dotsOptions: { type: "hexagon", color: "#1e3a8a" }, cornersSquareOptions: { type: "hexagon", color: "#2563eb" }, cornersDotOptions: { type: "circle", color: "#2563eb" } } },
  { label: "capsule", options: { dotsOptions: { type: "capsule", gradient: grad("#0f766e", "#0369a1") }, cornersSquareOptions: { type: "rounded-square", color: "#0f766e" }, cornersDotOptions: { type: "rounded-square", color: "#0369a1" } } },
  { label: "flower", options: { dotsOptions: { type: "flower", color: "#9d174d" }, cornersSquareOptions: { type: "flower", color: "#9d174d" }, cornersDotOptions: { type: "circle", color: "#be185d" }, backgroundOptions: { color: "#fff1f2" } } },
  { label: "diamond", options: { dotsOptions: { type: "diamond", gradient: grad("#111827", "#4338ca", "radial") }, cornersSquareOptions: { type: "diamond", color: "#111827" } } },
  { label: "leaf + outpoint", options: { dotsOptions: { type: "leaf", color: "#166534" }, cornersSquareOptions: { type: "outpoint", color: "#14532d" }, cornersDotOptions: { type: "outpoint", color: "#16a34a" } } }
]);

await browser.close();
