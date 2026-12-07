/**
 * qr-shape-studio must not change anything qr-code-styling already does. These tests render the same options
 * with plain qr-code-styling and with QRShapeStudio and require pixel-identical PNG exports.
 *
 * The "forced custom" cases register shapes that draw exactly what the standard square does. That pushes
 * QRShapeStudio through its full replace-and-repaint path, so module positions, finder positions,
 * colour inheritance, gradients, logo hiding and `shape: "circle"` are all checked against the original.
 */
import { resolve } from "node:path";
import type { Browser, Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openPage } from "./harness";

let browser: Browser;
let page: Page;

const LOGO =
  "data:image/svg+xml;base64," +
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="#2563eb"/></svg>`).toString("base64");

beforeAll(async () => {
  ({ browser, page } = await openPage());
  await page.addScriptTag({ path: resolve(__dirname, "../../node_modules/qr-code-styling/lib/qr-code-styling.js") });
  await page.evaluate(() => {
    const lib = (window as any).QRShapeStudioLib;
    // Same geometry as qr-code-styling's square dot / square frame / square centre.
    lib.registerShape({ name: "test-square", category: "dot", draw: ({ x, y, size }: any) => `M${x} ${y}h${size}v${size}h${-size}Z` });
    lib.registerShape({
      name: "test-square-frame",
      category: "cornerSquare",
      fillRule: "evenodd",
      draw: ({ x, y, size }: any) => {
        const d = size / 7;
        return `M${x} ${y}h${size}v${size}h${-size}Z M${x + d} ${y + d}h${size - 2 * d}v${size - 2 * d}h${-(size - 2 * d)}Z`;
      }
    });
    lib.registerShape({ name: "test-square-centre", category: "cornerDot", draw: ({ x, y, size }: any) => `M${x} ${y}h${size}v${size}h${-size}Z` });

    const pixels = async (qr: any) => {
      const blob: Blob = await qr.getRawData("png");
      const bmp = await createImageBitmap(blob);
      const c = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = c.getContext("2d")!;
      ctx.drawImage(bmp, 0, 0);
      return ctx.getImageData(0, 0, bmp.width, bmp.height).data;
    };
    /** Number of pixels whose RGBA differs by more than `tol` in any channel. */
    (window as any).compare = async (plain: any, plus: any, tol = 0) => {
      const a = await pixels(new (window as any).QRCodeStyling(plain));
      const b = await pixels(new lib.QRShapeStudio(plus));
      if (a.length !== b.length) return -1;
      let diff = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (Math.abs(a[i] - b[i]) > tol || Math.abs(a[i + 1] - b[i + 1]) > tol || Math.abs(a[i + 2] - b[i + 2]) > tol || Math.abs(a[i + 3] - b[i + 3]) > tol) diff++;
      }
      return diff;
    };
  });
});
afterAll(() => browser?.close());

const compare = (plain: object, plus: object, tol = 0): Promise<number> =>
  page.evaluate(([a, b, t]) => (window as any).compare(a, b, t), [plain, plus, tol] as const);

const base = { width: 330, height: 330, margin: 10, data: "https://qrcodechamp.com/fidelity", qrOptions: { errorCorrectionLevel: "Q" } };
const grad = { type: "linear", rotation: 0.6, colorStops: [{ offset: 0, color: "#7c3aed" }, { offset: 1, color: "#0e7490" }] };
const radial = { type: "radial", colorStops: [{ offset: 0, color: "#dc2626" }, { offset: 1, color: "#111827" }] };

it("control: a real custom shape does change the pixels", async () => {
  expect(await compare(base, { ...base, dotsOptions: { type: "heart" } })).toBeGreaterThan(1000);
});

describe("standard types are passed straight through", () => {
  const cases: [string, object][] = [
    ["defaults", {}],
    ["rounded + gradient", { dotsOptions: { type: "rounded", gradient: grad } }],
    ["classy + coloured corners", { dotsOptions: { type: "classy", color: "#1e3a8a" }, cornersSquareOptions: { type: "extra-rounded", color: "#be123c" }, cornersDotOptions: { type: "dot", color: "#059669" } }],
    ["extra-rounded + radial corners + round background", { dotsOptions: { type: "extra-rounded" }, cornersSquareOptions: { gradient: radial }, backgroundOptions: { color: "#fef3c7", round: 0.2 } }],
    ["dots + circle shape", { shape: "circle", dotsOptions: { type: "dots", color: "#0f172a" } }],
    ["logo", { image: LOGO, imageOptions: { imageSize: 0.35, margin: 3 }, dotsOptions: { type: "classy-rounded" } }]
  ];
  for (const [name, o] of cases) {
    it(name, async () => {
      expect(await compare({ ...base, ...o }, { ...base, ...o })).toBe(0);
    });
  }
});

describe("custom-shape path reproduces qr-code-styling exactly", () => {
  const cases: [string, object, object][] = [
    ["dots", {}, { dotsOptions: { type: "test-square" } }],
    ["dots + linear gradient (corners inherit it)", { dotsOptions: { gradient: grad } }, { dotsOptions: { type: "test-square", gradient: grad } }],
    [
      "frame + centre with their own colours",
      { cornersSquareOptions: { type: "square", color: "#dc2626" }, cornersDotOptions: { type: "square", gradient: radial } },
      { cornersSquareOptions: { type: "test-square-frame", color: "#dc2626" }, cornersDotOptions: { type: "test-square-centre", gradient: radial } }
    ],
    [
      "custom dots with standard extra-rounded frame and dot centre",
      { cornersSquareOptions: { type: "extra-rounded", color: "#1d4ed8" }, cornersDotOptions: { type: "dot" } },
      { dotsOptions: { type: "test-square" }, cornersSquareOptions: { type: "extra-rounded", color: "#1d4ed8" }, cornersDotOptions: { type: "dot" } }
    ],
    ["logo hides the same modules", { image: LOGO, imageOptions: { imageSize: 0.4, margin: 2 } }, { image: LOGO, imageOptions: { imageSize: 0.4, margin: 2 }, dotsOptions: { type: "test-square" } }],
    ["shape: circle keeps its decorative modules", { shape: "circle" }, { shape: "circle", dotsOptions: { type: "test-square" } }],
    ["roundSize: false", { dotsOptions: { roundSize: false } }, { dotsOptions: { type: "test-square", roundSize: false } }]
  ];
  for (const [name, plain, plus] of cases) {
    it(name, async () => {
      // Plain needs the square frame/centre spelled out: a custom dot type no longer feeds them its type.
      const p = { ...base, cornersSquareOptions: { type: "square" }, cornersDotOptions: { type: "square" }, ...plain };
      expect(await compare(p, { ...base, ...plus })).toBe(0);
    });
  }
});
