import { unitShape, type Extra } from "./define";
import { diamond, heart, polar, star, type Pen, type Point } from "./pen";
import type { ShapeArgs, ShapeDefinition } from "./types";

/**
 * Finder frames live in a 7×7-module box and must keep the 1:1:3:1:1 profile that scanners
 * look for: a ~1-module ring, a ~1-module light gap, then the 3×3 centre. `k` = one module.
 */
const k = 1 / 7;

const frame = (name: string, build: (p: Pen, a: ShapeArgs) => Pen, extra: Extra = {}) =>
  unitShape("cornerSquare", name, build, { fillRule: "evenodd", ...extra });

const centre = (name: string, build: (p: Pen, a: ShapeArgs) => Pen, extra: Extra = {}) =>
  unitShape("cornerDot", name, build, extra);

/** Pointy-top hexagon reaching `h` from the centre on both axes. */
const hexagon = (h: number): Point[] => [
  [0.5, 0.5 - h],
  [0.5 + h, 0.5 - h / 2],
  [0.5 + h, 0.5 + h / 2],
  [0.5, 0.5 + h],
  [0.5 - h, 0.5 + h / 2],
  [0.5 - h, 0.5 - h / 2]
];

const R = 2.5 * k; // outer corner radius for the "point" frames
const r = 1.5 * k;

export const finderShapes: ShapeDefinition[] = [
  // ── frames (outer) ──
  frame("rounded-square", (p) => p.roundRect(0, 0, 1, 1, [2 * k, 2 * k, 2 * k, 2 * k]).roundRect(k, k, 5 * k, 5 * k, [k, k, k, k])),
  frame("circle", (p) => p.circle(0.5, 0.5, 0.5).circle(0.5, 0.5, 2.5 * k)),
  // Scanners estimate the module size from the finder's width, so every frame is exactly 7 modules
  // wide and tall through its centre. A diamond's hole can't hold square-cornered centres.
  frame("diamond", (p) => p.poly(diamond(0.5)).poly(diamond(2.5 * k)), {
    compatibleCentres: ["diamond", "dot", "circle", "star"]
  }),
  // Hexagon stretched to the 7×7 box (a regular one is only 6.06 modules wide).
  // Hole a bit wider than 2.5 so the light gap on the diagonal stays ≥ 0.4 module next to a square centre.
  frame("hexagon", (p) => p.poly(hexagon(3.5 * k)).poly(hexagon(2.7 * k))),
  frame("shield", (p) =>
    p
      .M(0, 0).L(1, 0).L(1, 3.8 * k).C(1, 5.7 * k, 5.2 * k, 6.6 * k, 0.5, 1).C(1.8 * k, 6.6 * k, 0, 5.7 * k, 0, 3.8 * k).Z()
      .M(k, k).L(6 * k, k).L(6 * k, 4 * k).C(6 * k, 5.4 * k, 4.9 * k, 5.9 * k, 0.5, 6.05 * k).C(2.1 * k, 5.9 * k, k, 5.4 * k, k, 4 * k).Z()
  ),
  // Eight petals (on the axes and diagonals) around a round hole.
  frame("flower", (p) => p.poly(polar((t) => (3.2 + 0.3 * Math.cos(8 * t)) * k)).circle(0.5, 0.5, 2.5 * k)),
  // Sharp corner pointing at the QR centre / away from it; drawn for the top-left finder, then rotated.
  frame("inpoint", (p) => p.roundRect(0, 0, 1, 1, [R, R, 0, R]).roundRect(k, k, 5 * k, 5 * k, [r, r, 0, r]), { rotates: true }),
  frame("outpoint", (p) => p.roundRect(0, 0, 1, 1, [0, R, R, R]).roundRect(k, k, 5 * k, 5 * k, [0, r, r, r]), { rotates: true }),

  // ── centres (inner, 3×3-module box) ──
  // diamond/star/heart: ZXing reads them everywhere; jsQR misses them with some data + colour combinations.
  centre("circle", (p) => p.circle(0.5, 0.5, 0.5)),
  // Tips reach ~0.35 module into the gap: a plain diamond is full width on one row only and isn't detected.
  centre("diamond", (p) => p.poly(diamond(0.62)), { reliability: "medium" }),
  centre("star", (p) => p.poly(star(5, 0.56, 0.36, 0.5, 0.53)), { reliability: "medium" }),
  centre("heart", (p) => heart(p), { reliability: "medium" }),
  centre("rounded-square", (p) => p.roundRect(0, 0, 1, 1, [0.3, 0.3, 0.3, 0.3])),
  centre("inpoint", (p) => p.roundRect(0, 0, 1, 1, [0.4, 0.4, 0, 0.4]), { rotates: true }),
  centre("outpoint", (p) => p.roundRect(0, 0, 1, 1, [0, 0.4, 0.4, 0.4]), { rotates: true })
];
