export { QRShapeStudio, toInnerOptions } from "./core/QRShapeStudio";
export {
  STANDARD_DOT_TYPES,
  STANDARD_CORNER_SQUARE_TYPES,
  STANDARD_CORNER_DOT_TYPES,
  type Options,
  type DotsOptions,
  type CornerOptions,
  type Gradient,
  type Paint,
  type DownloadOptions,
  type ExtensionFunction,
  type FileExtension,
  type ErrorCorrectionLevel,
  type Mode,
  type ShapeCategory
} from "./core/options";
export { registerShape, unregisterShape, getAvailableShapes, getShape, hasShape, isStandardShape } from "./shapes/registry";
export type { ShapeArgs, ShapeDefinition, ShapeInfo } from "./shapes/types";
export { pen, Pen, regular, star, superellipse, polar, diamond, type Point } from "./shapes/pen";
export { analyzeScannability, parseColor, contrastRatio, type ScanReport, type ScanIssue } from "./utils/scannability";
export const VERSION = "0.1.0";
