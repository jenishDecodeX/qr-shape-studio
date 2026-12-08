import qrcode from "../engine/vendor/qrcode-generator.js";
import { needsUtf8, utf8ByteString, type ErrorCorrectionLevel, type Options, type Paint } from "../core/options";
import { effectiveOptions } from "../renderers/svg/compose";
import { getShape, isStandardShape } from "../shapes/registry";

export interface ScanIssue {
  code:
    | "low-contrast"
    | "inverted-colors"
    | "transparent-background"
    | "small-quiet-zone"
    | "logo-error-correction"
    | "logo-too-large"
    | "shape-reliability"
    | "invalid-data";
  severity: "warning" | "error";
  message: string;
}

export interface ScanReport {
  /** "risky" when any issue is an error, "warning" when any is a warning. */
  level: "good" | "warning" | "risky";
  issues: ScanIssue[];
  /** Lowest error-correction level suited to these options. */
  recommendedErrorCorrectionLevel: ErrorCorrectionLevel;
  /** Contrast ratio (WCAG formula) between the darkest-to-background worst case; undefined if colours can't be parsed. */
  contrast?: number;
  moduleCount?: number;
}

type RGBA = [number, number, number, number];
const NAMED: Record<string, RGBA> = { black: [0, 0, 0, 1], white: [255, 255, 255, 1], transparent: [0, 0, 0, 0] };

/** Parses #rgb, #rgba, #rrggbb, #rrggbbaa, rgb(), rgba() and black/white/transparent. */
export function parseColor(input: string): RGBA | undefined {
  const s = input.trim().toLowerCase();
  if (NAMED[s]) return NAMED[s];
  const hex = /^#([0-9a-f]{3,8})$/.exec(s)?.[1];
  if (hex && [3, 4, 6, 8].includes(hex.length)) {
    const full = hex.length <= 4 ? hex.replace(/./g, (c) => c + c) : hex;
    const n = (i: number) => parseInt(full.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), full.length === 8 ? n(6) / 255 : 1];
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(s)?.[1];
  if (fn) {
    const parts = fn.split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.every((n) => !Number.isNaN(n))) return [parts[0], parts[1], parts[2], parts[3] ?? 1];
  }
  return undefined;
}

const luminance = ([r, g, b]: RGBA): number => {
  const c = [r, g, b].map((v) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};

export const contrastRatio = (a: RGBA, b: RGBA): number => {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

const colorsOf = (p?: Paint, fallback?: string): string[] =>
  p?.gradient ? p.gradient.colorStops.map((s) => s.color) : p?.color ? [p.color] : fallback ? [fallback] : [];

const ECL_ORDER: ErrorCorrectionLevel[] = ["L", "M", "Q", "H"];

/** Static checks of options that affect whether a styled QR code still scans. Doesn't render anything. */
export function analyzeScannability(input: Options): ScanReport {
  const options = effectiveOptions(input);
  const issues: ScanIssue[] = [];
  const ecl = options.qrOptions?.errorCorrectionLevel ?? "Q";
  let recommended: ErrorCorrectionLevel = "M";

  // ── colours ──
  const fg = [
    ...colorsOf(options.dotsOptions, "#000"),
    ...colorsOf(options.cornersSquareOptions),
    ...colorsOf(options.cornersDotOptions)
  ].map(parseColor);
  const bgColors = colorsOf(options.backgroundOptions, "#fff").map(parseColor);
  let contrast: number | undefined;
  if (fg.every(Boolean) && bgColors.every(Boolean)) {
    const fgs = fg as RGBA[];
    const bgs = bgColors as RGBA[];
    if (bgs.some((c) => c[3] < 1)) {
      issues.push({
        code: "transparent-background",
        severity: "warning",
        message: "The background is (partly) transparent. Contrast then depends on where the code is placed."
      });
    }
    const opaque = bgs.filter((c) => c[3] > 0);
    if (opaque.length) {
      contrast = Math.min(...fgs.flatMap((f) => opaque.map((b) => contrastRatio(f, b))));
      if (contrast < 3) {
        issues.push({ code: "low-contrast", severity: "error", message: `Contrast ${contrast.toFixed(1)}:1 is too low; aim for 4.5:1 or more.` });
      } else if (contrast < 4.5) {
        issues.push({ code: "low-contrast", severity: "warning", message: `Contrast ${contrast.toFixed(1)}:1 is marginal; 4.5:1 or more scans reliably.` });
      }
      const fgL = Math.max(...fgs.map(luminance));
      const bgL = Math.min(...opaque.map(luminance));
      if (fgL > bgL) {
        issues.push({
          code: "inverted-colors",
          severity: "warning",
          message: "Light modules on a dark background: some older scanners only read dark-on-light codes."
        });
      }
    }
  }

  // ── matrix size / quiet zone ──
  let moduleCount: number | undefined;
  if (options.data) {
    try {
      const qr = qrcode((options.qrOptions?.typeNumber ?? 0) as never, ecl);
      const data = needsUtf8(options) ? utf8ByteString(options.data) : options.data;
      qr.addData(data, options.qrOptions?.mode ?? guessMode(data));
      qr.make();
      moduleCount = qr.getModuleCount();
    } catch {
      issues.push({ code: "invalid-data", severity: "error", message: "The data does not fit this QR version / error-correction level." });
    }
  }
  if (moduleCount) {
    const size = Math.min(options.width ?? 300, options.height ?? 300);
    const margin = options.margin ?? 0;
    const moduleSize = (size - 2 * margin) / moduleCount;
    const quiet = margin / moduleSize;
    const bgIsPlain = !options.backgroundOptions?.gradient;
    if (quiet < 2 && bgIsPlain) {
      issues.push({
        code: "small-quiet-zone",
        severity: "warning",
        message: `Margin is ${quiet.toFixed(1)} modules. Keep at least 2 (the standard asks for 4) unless the code is placed on a plain light area.`
      });
    }
  }

  // ── logo ──
  if (options.image) {
    const imageSize = options.imageOptions?.imageSize ?? 0.4;
    recommended = imageSize > 0.3 ? "H" : "Q";
    if (ECL_ORDER.indexOf(ecl) < ECL_ORDER.indexOf(recommended)) {
      issues.push({
        code: "logo-error-correction",
        severity: ecl === "L" || ecl === "M" ? "error" : "warning",
        message: `With a logo use error correction "${recommended}" (currently "${ecl}").`
      });
    }
    if (imageSize > 0.5) {
      issues.push({ code: "logo-too-large", severity: "warning", message: `imageSize ${imageSize} is large; keep it at 0.5 or below.` });
    }
  }

  // ── shapes ──
  const shapes: [string, "dot" | "cornerSquare" | "cornerDot", string | undefined][] = [
    ["dots", "dot", options.dotsOptions?.type],
    ["finder frame", "cornerSquare", options.cornersSquareOptions?.type],
    ["finder centre", "cornerDot", options.cornersDotOptions?.type]
  ];
  for (const [label, cat, type] of shapes) {
    if (!type || isStandardShape(cat, type)) continue;
    const rel = getShape(cat, type)?.reliability;
    if (rel && rel !== "high") {
      issues.push({
        code: "shape-reliability",
        severity: rel === "low" ? "error" : "warning",
        message: `The "${type}" ${label} shape scored ${rel} reliability in scan tests; prefer error correction "H" and a plain background.`
      });
      recommended = "H";
    }
  }
  const frame = options.cornersSquareOptions?.type;
  const centre = options.cornersDotOptions?.type;
  const compatible = frame ? getShape("cornerSquare", frame)?.compatibleCentres : undefined;
  if (compatible && centre && !compatible.includes(centre)) {
    issues.push({
      code: "shape-reliability",
      severity: "error",
      message: `The "${frame}" finder frame doesn't scan with a "${centre}" centre. Use one of: ${compatible.join(", ")}.`
    });
  }
  if ((options.dotsOptions?.scale ?? 1) < 0.75) recommended = "H";

  const level = issues.some((i) => i.severity === "error") ? "risky" : issues.length ? "warning" : "good";
  return { level, issues, recommendedErrorCorrectionLevel: recommended, contrast, moduleCount };
}

function guessMode(data: string): "Numeric" | "Alphanumeric" | "Byte" {
  if (/^[0-9]*$/.test(data)) return "Numeric";
  if (/^[0-9A-Z $%*+\-./:]*$/.test(data)) return "Alphanumeric";
  return "Byte";
}
