/** Shape names drawn by qr-code-styling itself (kept with their original meaning). */
export const STANDARD_DOT_TYPES = ["square", "dots", "rounded", "classy", "classy-rounded", "extra-rounded"] as const;
export const STANDARD_CORNER_SQUARE_TYPES = ["square", "dot", "extra-rounded", "dots", "rounded", "classy", "classy-rounded"] as const;
export const STANDARD_CORNER_DOT_TYPES = ["square", "dot", "dots", "rounded", "classy", "classy-rounded", "extra-rounded"] as const;

export type ShapeCategory = "dot" | "cornerSquare" | "cornerDot";

export type FileExtension = "svg" | "png" | "jpeg" | "webp";
export type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";
export type Mode = "Numeric" | "Alphanumeric" | "Byte" | "Kanji";
export type TypeNumber = number; // 0 (auto) – 40

export interface Gradient {
  type: "linear" | "radial";
  /** Radians, like qr-code-styling. */
  rotation?: number;
  colorStops: { offset: number; color: string }[];
}

export interface Paint {
  color?: string;
  gradient?: Gradient;
}

/** `type` accepts every standard qr-code-styling name plus any registered shape name. */
export interface DotsOptions extends Paint {
  type?: string;
  /** qr-code-styling's own option: floor the module size to whole pixels (default true). */
  roundSize?: boolean;
  /**
   * qr-shape-studio: size of a custom shape inside its module, 0.5–1 (default 1).
   * Ignored by the standard qr-code-styling types.
   */
  scale?: number;
  /**
   * qr-shape-studio: draw the 5×5 alignment patterns (QR version 2+) as plain squares when a custom shape
   * is used. Default false: they take the dot shape like every other module (ZXing and phone cameras read
   * them; the strict jsQR decoder misses some shapes, so set true if you scan with jsQR).
   */
  squareAlignmentPatterns?: boolean;
}

export interface CornerOptions extends Paint {
  type?: string;
}

export interface Options {
  type?: "canvas" | "svg";
  shape?: "square" | "circle";
  width?: number;
  height?: number;
  margin?: number;
  data?: string;
  image?: string;
  qrOptions?: {
    typeNumber?: TypeNumber;
    mode?: Mode;
    errorCorrectionLevel?: ErrorCorrectionLevel;
  };
  imageOptions?: {
    saveAsBlob?: boolean;
    hideBackgroundDots?: boolean;
    imageSize?: number;
    crossOrigin?: string;
    margin?: number;
  };
  dotsOptions?: DotsOptions;
  cornersSquareOptions?: CornerOptions;
  cornersDotOptions?: CornerOptions;
  backgroundOptions?: Paint & { round?: number };
  /** Node.js only: the `JSDOM` class, passed through to qr-code-styling. */
  jsdom?: unknown;
  /** Node.js only: the `canvas` module, passed through to qr-code-styling. */
  nodeCanvas?: unknown;
}

export interface DownloadOptions {
  name?: string;
  extension?: FileExtension;
}

export type ExtensionFunction = (svg: SVGElement, options: Options) => void;

/**
 * qr-code-styling's byte encoder keeps only the low 8 bits of each character, so text with characters
 * above U+00FF (emoji, CJK, ✓…) is corrupted. Such text is handed over as its UTF-8 bytes instead.
 * Latin-1/ASCII text is left untouched so existing codes render exactly as before.
 */
export const needsUtf8 = (o: Options): boolean =>
  (!o.qrOptions?.mode || o.qrOptions.mode === "Byte") && /[^\u0000-ÿ]/.test(o.data ?? "");

export const utf8ByteString = (s: string): string =>
  Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join("");

type Plain = Record<string, unknown>;
const isPlain = (v: unknown): v is Plain => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Same semantics as qr-code-styling's mergeDeep: objects merge, arrays and other values replace,
 * and an explicit `undefined` clears a value (so `update({ dotsOptions: { gradient: undefined } })` works).
 */
export function mergeDeep<T>(target: T, source: unknown): T {
  if (!isPlain(source) || !isPlain(target)) return target;
  const out: Plain = { ...target };
  for (const key of Object.keys(source)) {
    const s = source[key];
    const t = out[key];
    out[key] = isPlain(t) && isPlain(s) ? mergeDeep(t, s) : s;
  }
  return out as T;
}
