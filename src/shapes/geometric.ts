import { dot } from "./define";
import { diamond, regular, star, superellipse, type Point } from "./pen";

// Every shape covers the module centre (decoders sample there) and stays inside its cell.

const a = 0.31;
const b = 0.69;
const crossPoints: Point[] = [
  [a, 0], [b, 0], [b, a], [1, a], [1, b], [b, b],
  [b, 1], [a, 1], [a, b], [0, b], [0, a], [a, a]
];

export const geometricDots = [
  dot("circle", (p) => p.circle(0.5, 0.5, 0.47)),
  dot("diamond", (p) => p.poly(diamond(0.5))),
  dot("triangle", (p) => p.poly([[0.5, 0.04], [0.98, 0.92], [0.02, 0.92]])),
  dot("hexagon", (p) => p.poly(regular(6, 0.5, 0))),
  dot("octagon", (p) => p.poly(regular(8, 0.5 / Math.cos(Math.PI / 8), Math.PI / 8))),
  dot("pentagon", (p) => p.poly(regular(5, 0.52, -Math.PI / 2, 0.5, 0.54))),
  dot("squircle", (p) => p.poly(superellipse(0.5, 4))),
  dot("star", (p) => p.poly(star(5, 0.53, 0.27, 0.5, 0.54))),
  dot("cross", (p) => p.poly(crossPoints)),
  dot("small-square", (p) => p.poly([[0.15, 0.15], [0.85, 0.15], [0.85, 0.85], [0.15, 0.85]])),
  dot("tiny-square", (p) => p.poly([[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75]]))
];
