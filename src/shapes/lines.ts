import { dot } from "./define";
import type { Pen } from "./pen";
import type { ShapeArgs } from "./types";

/**
 * Bar through the cell along one axis. Ends touching a neighbour on that axis are flat and reach
 * the cell edge, so runs of modules merge into one line. Free ends get a rounded cap when `round`.
 */
function bar(p: Pen, a: ShapeArgs, vertical: boolean, thickness: number, round: boolean): Pen {
  const t = thickness * a.scale;
  const lo = 0.5 - t / 2;
  const before = vertical ? a.getNeighbor(0, -1) : a.getNeighbor(-1, 0);
  const after = vertical ? a.getNeighbor(0, 1) : a.getNeighbor(1, 0);
  const inset = round ? 0.05 : 0;
  const s = before ? 0 : inset;
  const e = after ? 1 : 1 - inset;
  const capS = round && !before ? t / 2 : 0;
  const capE = round && !after ? t / 2 : 0;
  // Draw in "along/across" space, then swap for horizontal bars. Clockwise on screen either way.
  if (vertical) {
    return p.roundRect(lo, s, t, e - s, [capS, capS, capE, capE]);
  }
  return p.roundRect(s, lo, e - s, t, [capS, capE, capE, capS]);
}

export const lineDots = [
  dot("vertical-line", (p, a) => bar(p, a, true, 0.72, false), { connected: true }),
  dot("horizontal-line", (p, a) => bar(p, a, false, 0.72, false), { connected: true }),
  dot("thin-rounded-line", (p, a) => bar(p, a, true, 0.46, true), { connected: true }),
  dot("capsule", (p, a) => bar(p, a, false, 0.8, true), { connected: true })
];
