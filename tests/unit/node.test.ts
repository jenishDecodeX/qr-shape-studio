/** Runs against the built package, like a consumer would. */
import { JSDOM } from "jsdom";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

describe("server / Node.js", () => {
  it("imports without touching browser globals (SSR safe)", async () => {
    expect(typeof (globalThis as { window?: unknown }).window).toBe("undefined");
    const mod = await import("../../dist/index.js");
    expect(typeof mod.QRShapeStudio).toBe("function");
    expect(mod.getAvailableShapes("dot").length).toBeGreaterThan(20);
    expect(() => new mod.QRShapeStudio({ data: "x" })).toThrow(/needs a browser/);
  });

  it("CommonJS build loads too", () => {
    const req = createRequire(import.meta.url);
    const cjs = req("../../dist/index.cjs");
    expect(typeof cjs.QRShapeStudio).toBe("function");
    expect(cjs.VERSION).toBe(req("../../package.json").version);
  });

  it("renders SVG in Node through jsdom with custom shapes and no leftover markers", async () => {
    const { QRShapeStudio } = await import("../../dist/index.js");
    const qr = new QRShapeStudio({
      jsdom: JSDOM,
      type: "svg",
      width: 300,
      height: 300,
      data: "https://qrcodechamp.com",
      dotsOptions: { type: "heart", color: "#e11d48" },
      cornersSquareOptions: { type: "shield", color: "#111827" },
      cornersDotOptions: { type: "star" }
    });
    const svg = String(await qr.getRawData("svg"));
    expect(svg).toContain("<svg");
    expect(svg).toContain('fill="#e11d48"');
    // qr-shape-studio writes d first, then clip-rule (qr-code-styling's own frames use the opposite order).
    const ours = /<path d="[^"]*" clip-rule="evenodd"/;
    expect(svg).toMatch(ours);
    expect(svg).not.toMatch(/rgba\(1, 2, [345], 0\)/);
    // Updating back to standard types removes every custom path.
    qr.update({ dotsOptions: { type: "rounded" }, cornersSquareOptions: { type: "square" }, cornersDotOptions: { type: "square" } });
    const plain = String(await qr.getRawData("svg"));
    expect(plain).not.toMatch(ours);
    expect(plain).not.toMatch(/rgba\(1, 2, [345], 0\)/);
    qr.destroy();
    expect(() => qr.update()).toThrow(/destroyed/);
  });

  it("passes options to a user extension, after the custom shapes are drawn", async () => {
    const { QRShapeStudio } = await import("../../dist/index.js");
    let seen: string | undefined;
    const qr = new QRShapeStudio({ jsdom: JSDOM, type: "svg", data: "ext", dotsOptions: { type: "diamond" } });
    qr.applyExtension((svg, options) => {
      seen = options.dotsOptions?.type;
      const mark = svg.ownerDocument.createElementNS("http://www.w3.org/2000/svg", "desc");
      mark.textContent = `paths:${svg.querySelectorAll("path").length}`;
      svg.appendChild(mark);
    });
    const svg = String(await qr.getRawData("svg"));
    expect(seen).toBe("diamond");
    expect(Number(/paths:(\d+)/.exec(svg)?.[1])).toBeGreaterThan(50);
    qr.deleteExtension();
    expect(String(await qr.getRawData("svg"))).not.toContain("paths:");
  });
});
