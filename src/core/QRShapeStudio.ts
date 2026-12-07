import QRCodeStylingImport from "qr-code-styling";
import { compose, effectiveOptions, planFor, SENTINEL, type ComposePlan } from "../renderers/svg/compose";
import { getAvailableShapes } from "../shapes/registry";
import type { ShapeInfo } from "../shapes/types";
import { analyzeScannability, type ScanReport } from "../utils/scannability";
import {
  mergeDeep,
  needsUtf8,
  utf8ByteString,
  type DownloadOptions,
  type ExtensionFunction,
  type FileExtension,
  type Options,
  type ShapeCategory
} from "./options";

/** The bits of qr-code-styling we call: all public methods. */
interface Inner {
  update(options?: unknown): void;
  append(container?: HTMLElement): void;
  applyExtension(extension: (svg: SVGElement, options: unknown) => void): void;
  getRawData(extension?: FileExtension): Promise<Blob | Uint8Array | null>;
  download(options?: DownloadOptions): Promise<void>;
}
type InnerCtor = new (options?: unknown) => Inner;

// qr-code-styling ships a UMD bundle: unwrap `.default` when a loader adds one.
const QRCodeStyling: InnerCtor =
  ((QRCodeStylingImport as unknown as { default?: InnerCtor }).default ?? QRCodeStylingImport) as unknown as InnerCtor;

/**
 * Translate user options to qr-code-styling options. With no custom shapes it is a straight pass-through.
 * Otherwise every layer is drawn with a SENTINEL colour (and plain squares where a custom shape will go)
 * and `compose` swaps in the real shapes and colours.
 */
export function toInnerOptions(options: Options, plan?: ComposePlan): Options {
  if (options.data && needsUtf8(options)) options = { ...options, data: utf8ByteString(options.data) };
  const dots = options.dotsOptions ?? {};
  const cs = options.cornersSquareOptions ?? {};
  const cd = options.cornersDotOptions ?? {};
  if (!plan) {
    // Explicit keys (even undefined) so an earlier custom render's markers are cleared on update().
    return {
      ...options,
      dotsOptions: { ...dots, color: dots.color ?? "#000", gradient: dots.gradient },
      cornersSquareOptions: { type: cs.type, color: cs.color, gradient: cs.gradient },
      cornersDotOptions: { type: cd.type, color: cd.color, gradient: cd.gradient }
    };
  }
  // Finder types left unset normally inherit the dot type; a custom dot shape doesn't, they fall back to square.
  const fallback = plan.dots.shape ? "square" : undefined;
  return {
    ...options,
    dotsOptions: { ...dots, type: plan.dots.shape ? "square" : dots.type, color: SENTINEL.dots, gradient: undefined },
    cornersSquareOptions: {
      type: plan.cornersSquare.shape ? "square" : cs.type ?? fallback,
      color: SENTINEL.cornersSquare,
      gradient: undefined
    },
    cornersDotOptions: {
      type: plan.cornersDot.shape ? "square" : cd.type ?? fallback,
      color: SENTINEL.cornersDot,
      gradient: undefined
    }
  };
}

const innerOptions = (options: Options): Options => {
  const effective = effectiveOptions(options);
  return toInnerOptions(effective, planFor(effective));
};

export class QRShapeStudio {
  private _options: Options;
  private _inner?: Inner;
  private _container?: HTMLElement;
  private _userExtension?: ExtensionFunction;

  constructor(options: Options = {}) {
    if (typeof window === "undefined" && !options.jsdom) {
      throw new Error(
        "QRShapeStudio needs a browser. In SSR frameworks create it in an effect (e.g. useEffect), " +
          "or in Node.js pass the `jsdom` and `nodeCanvas` options."
      );
    }
    const merged = mergeDeep<Options>({}, options);
    const inner = innerOptions(merged); // validates shape names before anything renders
    this._options = merged;
    // Create empty (qr-code-styling skips rendering without data), attach the hook, then render once.
    const qr = new QRCodeStyling({ ...inner, data: "" });
    qr.applyExtension((svg) => this._compose(svg));
    this._inner = qr;
    qr.update(inner);
  }

  private _compose(svg: SVGElement): void {
    const effective = effectiveOptions(this._options);
    const plan = planFor(effective);
    if (plan) compose(svg, effective, plan);
    this._userExtension?.(svg, this._options);
  }

  private get inner(): Inner {
    if (!this._inner) throw new Error("QRShapeStudio: this instance was destroyed.");
    return this._inner;
  }

  /** Merge new options (same rules as qr-code-styling) and re-render. */
  update(options?: Options): void {
    const inner = this.inner;
    const merged = options ? mergeDeep(this._options, options) : this._options;
    const next = innerOptions(merged);
    this._options = merged;
    inner.update(next);
  }

  append(container?: HTMLElement): void {
    this.inner.append(container);
    if (container) this._container = container;
  }

  /** Same contract as qr-code-styling: `extension(svg, options)` runs after the shapes are drawn. */
  applyExtension(extension: ExtensionFunction): void {
    if (typeof extension !== "function") throw new Error("applyExtension: extension must be a function.");
    this._userExtension = extension;
    this.inner.update();
  }

  deleteExtension(): void {
    this._userExtension = undefined;
    this.inner.update();
  }

  getRawData(extension: FileExtension = "png"): Promise<Blob | Uint8Array | null> {
    return this.inner.getRawData(extension);
  }

  download(options?: DownloadOptions): Promise<void> {
    return this.inner.download(options);
  }

  /** Shapes usable with this package (standard + built-in + registered). */
  getAvailableShapes(category?: ShapeCategory): ShapeInfo[] {
    return getAvailableShapes(category);
  }

  /** Contrast, quiet zone, logo and shape checks for the current options. */
  getScannability(): ScanReport {
    return analyzeScannability(this._options);
  }

  /** Current options (a copy). */
  getOptions(): Options {
    return mergeDeep<Options>({}, this._options);
  }

  /** Empty the container and release the renderer. The instance can't be used afterwards. */
  destroy(): void {
    if (this._container) this._container.innerHTML = "";
    this._container = undefined;
    this._userExtension = undefined;
    this._inner = undefined;
  }
}
