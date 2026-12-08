import qrcode from "../../src/engine/vendor/qrcode-generator.js";
import { describe, expect, it } from "vitest";
import { toInnerOptions } from "../../src/core/QRShapeStudio";
import { mergeDeep, utf8ByteString } from "../../src/core/options";
import { effectiveOptions, planFor, SENTINEL } from "../../src/renderers/svg/compose";
import { alignmentCentres } from "../../src/utils/alignment";
import { analyzeScannability, contrastRatio, parseColor } from "../../src/utils/scannability";

describe("alignment pattern table", () => {
  it("matches the patterns qrcode-generator actually places, versions 1–40", () => {
    for (let v = 1; v <= 40; v++) {
      const qr = qrcode(v as never, "L");
      qr.addData("A");
      qr.make();
      const count = qr.getModuleCount();
      const centres = alignmentCentres(count);
      expect(centres.length).toBe(v === 1 ? 0 : v < 7 ? 1 : (Math.floor(v / 7) + 2) ** 2 - 3);
      for (const [c, r] of centres) {
        // dark centre, light ring at distance 1, dark ring at distance 2
        expect(qr.isDark(r, c)).toBe(true);
        expect(qr.isDark(r - 1, c) || qr.isDark(r, c + 1)).toBe(false);
        expect(qr.isDark(r - 2, c) && qr.isDark(r + 2, c + 2)).toBe(true);
      }
    }
  });
});

describe("option translation", () => {
  it("passes standard types straight through", () => {
    const o = { data: "x", dotsOptions: { type: "classy", color: "#123" }, cornersSquareOptions: { type: "extra-rounded" } };
    expect(planFor(o)).toBeUndefined();
    const inner = toInnerOptions(o);
    expect(inner.dotsOptions).toMatchObject({ type: "classy", color: "#123" });
    expect(inner.cornersSquareOptions?.type).toBe("extra-rounded");
    // Explicit keys clear earlier markers on update().
    expect("color" in inner.cornersDotOptions!).toBe(true);
  });

  it("draws custom layers as marked squares", () => {
    const o = { data: "x", dotsOptions: { type: "heart", color: "#f00" }, cornersDotOptions: { type: "star" } };
    const plan = planFor(o)!;
    const inner = toInnerOptions(o, plan);
    expect(inner.dotsOptions).toMatchObject({ type: "square", color: SENTINEL.dots, gradient: undefined });
    expect(inner.cornersSquareOptions).toMatchObject({ type: "square", color: SENTINEL.cornersSquare });
    expect(inner.cornersDotOptions).toMatchObject({ type: "square", color: SENTINEL.cornersDot });
  });

  it("keeps standard finder types when only the dots are custom", () => {
    const o = { dotsOptions: { type: "hexagon" }, cornersSquareOptions: { type: "extra-rounded" }, cornersDotOptions: { type: "dot" } };
    const inner = toInnerOptions(o, planFor(o));
    expect(inner.cornersSquareOptions?.type).toBe("extra-rounded");
    expect(inner.cornersDotOptions?.type).toBe("dot");
  });

  it("rejects unknown shape names with a helpful message", () => {
    expect(() => planFor({ dotsOptions: { type: "blobby" } })).toThrow(/unknown dot shape "blobby"/);
  });

  it("gives a frame its first compatible centre when none is chosen", () => {
    expect(effectiveOptions({ cornersSquareOptions: { type: "diamond" } }).cornersDotOptions?.type).toBe("diamond");
    expect(effectiveOptions({ cornersSquareOptions: { type: "diamond" }, cornersDotOptions: { type: "circle" } }).cornersDotOptions?.type).toBe("circle");
  });

  it("encodes text beyond Latin-1 as UTF-8 bytes, leaves Latin-1 alone", () => {
    expect(toInnerOptions({ data: "✓ 你好" }).data).toBe(utf8ByteString("✓ 你好"));
    expect(toInnerOptions({ data: "Ünïcödé" }).data).toBe("Ünïcödé");
    expect(toInnerOptions({ data: "✓", qrOptions: { mode: "Kanji" } }).data).toBe("✓");
  });

  it("mergeDeep follows qr-code-styling semantics", () => {
    const a = { dotsOptions: { type: "heart", gradient: { type: "linear" as const, colorStops: [] } }, width: 1 };
    const b = mergeDeep(a, { dotsOptions: { gradient: undefined }, width: 2 });
    expect(b).toEqual({ dotsOptions: { type: "heart", gradient: undefined }, width: 2 });
    expect(a.width).toBe(1);
  });
});

describe("scannability", () => {
  it("parses colours and computes contrast", () => {
    expect(parseColor("#fff")).toEqual([255, 255, 255, 1]);
    expect(parseColor("#00000080")?.[3]).toBeCloseTo(0.5, 1);
    expect(parseColor("rgb(10, 20, 30)")).toEqual([10, 20, 30, 1]);
    expect(parseColor("hsl(1,2%,3%)")).toBeUndefined();
    expect(contrastRatio([0, 0, 0, 1], [255, 255, 255, 1])).toBeCloseTo(21, 0);
  });

  it("reports a plain default code as good, apart from the margin", () => {
    const r = analyzeScannability({ data: "https://example.com", margin: 30 });
    expect(r.level).toBe("good");
    expect(r.moduleCount).toBe(25);
  });

  it("flags low contrast, inverted colours, small quiet zones, logos and bad finder pairs", () => {
    expect(analyzeScannability({ dotsOptions: { color: "#bbb" } }).issues.map((i) => i.code)).toContain("low-contrast");
    expect(analyzeScannability({ dotsOptions: { color: "#fff" }, backgroundOptions: { color: "#000" } }).issues.map((i) => i.code)).toContain("inverted-colors");
    expect(analyzeScannability({ data: "x", margin: 0 }).issues.map((i) => i.code)).toContain("small-quiet-zone");
    const logo = analyzeScannability({ data: "x", margin: 40, image: "logo.png", qrOptions: { errorCorrectionLevel: "M" } });
    expect(logo.level).toBe("risky");
    expect(logo.recommendedErrorCorrectionLevel).toBe("H");
    const pair = analyzeScannability({ cornersSquareOptions: { type: "diamond" }, cornersDotOptions: { type: "square" } });
    expect(pair.level).toBe("risky");
  });

  it("checks every gradient stop", () => {
    const r = analyzeScannability({
      dotsOptions: { gradient: { type: "linear", colorStops: [{ offset: 0, color: "#000" }, { offset: 1, color: "#eee" }] } }
    });
    expect(r.level).toBe("risky");
  });
});
