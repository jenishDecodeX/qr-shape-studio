import type { ShapeCategory } from "../core/options";

export interface ShapeArgs {
  /** Top-left of the box the shape must stay inside (px, SVG user space). */
  x: number;
  y: number;
  /** Box size: one module for dots, 7 modules for finder frames, 3 for finder centres. */
  size: number;
  /** Module position (dots only; 0 for finder shapes). Can be outside 0..count-1 with `shape: "circle"`. */
  row: number;
  col: number;
  /** `dotsOptions.scale` (dots only, 0.5–1). Already applied to x/y/size unless the shape is `connected`. */
  scale: number;
  /** Is the module at (col + dx, row + dy) drawn? Always false for finder shapes. */
  getNeighbor: (dx: number, dy: number) => boolean;
  /**
   * Finder rotation in radians (0 top-left, π/2 top-right, -π/2 bottom-left); 0 for dots. A shape that should
   * turn with its finder rotates its own coordinates, e.g. `pen(x, y, size, rotation)`. Don't return an SVG
   * transform: Chromium mis-renders rotated evenodd paths inside clip paths.
   */
  rotation: number;
}

export interface ShapeDefinition {
  /** Unique kebab-case name used in `type`. */
  name: string;
  category: ShapeCategory;
  /** Human label for UIs. */
  label?: string;
  /** Returns SVG path data. SVG is the canonical format: PNG/JPEG/WebP are rasterized from it. */
  draw: (args: ShapeArgs) => string;
  /** The shape joins neighbouring modules, so it gets the full cell (dots only). */
  connected?: boolean;
  /** `evenodd` for frames with a hole. Default `nonzero`. */
  fillRule?: "nonzero" | "evenodd";
  /**
   * Finder frames only: the centres that scan inside this frame. The first one is used when
   * `cornersDotOptions.type` is unset, and the scannability report flags any other choice.
   */
  compatibleCentres?: string[];
  /** Measured scan reliability (built-ins come from the scan test suite). */
  reliability?: "high" | "medium" | "low";
}

export interface ShapeInfo {
  name: string;
  category: ShapeCategory;
  label: string;
  source: "qr-code-styling" | "built-in" | "custom";
  reliability?: "high" | "medium" | "low";
}
