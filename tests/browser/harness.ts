import { existsSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium, type Browser, type Page } from "playwright-core";
import jsQR from "jsqr";
import { readBarcodes } from "zxing-wasm/reader";

export const BUNDLE = resolve(__dirname, "../../dist/qr-shape-studio.iife.js");

/** CHROME_PATH, playwright's default, or the newest Chromium in the local ms-playwright cache. */
function chromePath(): string | undefined {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  try {
    const p = chromium.executablePath();
    if (p && existsSync(p)) return p;
  } catch {
    /* fall through */
  }
  const cache =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    (process.env.LOCALAPPDATA ? join(process.env.LOCALAPPDATA, "ms-playwright") : join(process.env.HOME || "", ".cache/ms-playwright"));
  if (!existsSync(cache)) return undefined;
  const dirs = readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const d of dirs) {
    for (const rel of ["chrome-win64/chrome.exe", "chrome-win/chrome.exe", "chrome-linux/chrome", "chrome-linux64/chrome", "chrome-mac/Chromium.app/Contents/MacOS/Chromium"]) {
      const p = join(cache, d, rel);
      if (existsSync(p)) return p;
    }
  }
  return undefined;
}

export async function openPage(): Promise<{ browser: Browser; page: Page }> {
  const browser = await chromium.launch({ executablePath: chromePath(), headless: true });
  const page = await browser.newPage();
  await page.setContent("<!doctype html><html><body><div id='c'></div></body></html>");
  await page.addScriptTag({ path: BUNDLE });
  await page.evaluate(() => {
    /** Render, export, then decode the exported file back to RGBA pixels (as a scanner would see it). */
    (window as any).renderCase = async (options: any, extension: string) => {
      const { QRShapeStudio } = (window as any).QRShapeStudioLib;
      const qr = new QRShapeStudio(options);
      const blob: Blob = await qr.getRawData(extension);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const bitmap = await createImageBitmap(
        extension === "svg" ? await svgToPng(blob, options.width ?? 300, options.height ?? 300) : blob
      );
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
      const ctx = canvas.getContext("2d")!;
      // White underlay, like printing: transparent pixels would otherwise read as black.
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, bitmap.width, bitmap.height);
      ctx.drawImage(bitmap, 0, 0);
      const img = ctx.getImageData(0, 0, bitmap.width, bitmap.height);
      let bin = "";
      const chunk = 0x8000;
      for (let i = 0; i < img.data.length; i += chunk) bin += String.fromCharCode(...img.data.subarray(i, i + chunk));
      let fileBin = "";
      for (let i = 0; i < bytes.length; i += chunk) fileBin += String.fromCharCode(...bytes.subarray(i, i + chunk));
      return { width: img.width, height: img.height, rgba: btoa(bin), file: btoa(fileBin), mime: blob.type };
    };
    async function svgToPng(blob: Blob, w: number, h: number): Promise<Blob> {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      await new Promise((ok, fail) => {
        img.onload = ok;
        img.onerror = fail;
        img.src = url;
      });
      const c = new OffscreenCanvas(w, h);
      c.getContext("2d")!.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      return c.convertToBlob({ type: "image/png" });
    }
  });
  return { browser, page };
}

export interface Rendered {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  file: Buffer;
  mime: string;
}

export async function render(page: Page, options: Record<string, unknown>, extension = "png"): Promise<Rendered> {
  const r = await page.evaluate(([o, e]) => (window as any).renderCase(o, e), [options, extension] as const);
  return {
    width: r.width,
    height: r.height,
    rgba: new Uint8ClampedArray(Buffer.from(r.rgba, "base64")),
    file: Buffer.from(r.file, "base64"),
    mime: r.mime
  };
}

export interface DecodeResult {
  jsqr?: string;
  zxing?: string;
}

/** Decode with two independent decoders. Padding mimics placing the code on white paper. */
export async function decode(img: Rendered): Promise<DecodeResult> {
  const pad = Math.round(Math.min(img.width, img.height) * 0.1);
  const W = img.width + pad * 2;
  const H = img.height + pad * 2;
  const data = new Uint8ClampedArray(W * H * 4).fill(255);
  for (let y = 0; y < img.height; y++) {
    data.set(img.rgba.subarray(y * img.width * 4, (y + 1) * img.width * 4), ((y + pad) * W + pad) * 4);
  }
  const j = jsQR(data, W, H, { inversionAttempts: "attemptBoth" });
  let zxing: string | undefined;
  try {
    const res = await readBarcodes({ data, width: W, height: H, colorSpace: "srgb" } as unknown as ImageData, {
      formats: ["QRCode"],
      tryHarder: true,
      tryInvert: true,
      maxNumberOfSymbols: 1
    });
    zxing = res.find((r) => r.isValid)?.text;
  } catch {
    zxing = undefined;
  }
  return { jsqr: j?.data, zxing };
}
