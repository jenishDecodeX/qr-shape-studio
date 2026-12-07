import { dot } from "./define";
import { heart } from "./pen";

const petals = (n: number, dist: number) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i * 2 * Math.PI) / n - Math.PI / 2;
    return [0.5 + dist * Math.cos(t), 0.5 + dist * Math.sin(t)] as const;
  });

export const creativeDots = [
  dot("heart", (p) => heart(p)),
  // Opposite corners fully rounded, the other two nearly sharp.
  dot("leaf", (p) => p.roundRect(0, 0, 1, 1, [0.5, 0.08, 0.5, 0.08])),
  dot("clover", (p) => {
    for (const [u, v] of petals(4, 0.24)) p.circle(u, v, 0.25);
    return p.circle(0.5, 0.5, 0.25);
  }),
  dot("flower", (p) => {
    for (const [u, v] of petals(6, 0.27)) p.circle(u, v, 0.2);
    return p.circle(0.5, 0.5, 0.24);
  }),
  // Point at the top, round bottom; the straight sides are tangent to the circle.
  dot("water-drop", (p) => p.M(0.5, 0.02).L(0.788, 0.404).A(0.36, 1, 1, 0.212, 0.404).Z()),
  // Four-pointed sparkle with curved sides, fat enough to cover the centre.
  dot("sparkle", (p) =>
    p.M(0.5, 0).Q(0.6, 0.4, 1, 0.5).Q(0.6, 0.6, 0.5, 1).Q(0.4, 0.6, 0, 0.5).Q(0.4, 0.4, 0.5, 0).Z()
  )
];
