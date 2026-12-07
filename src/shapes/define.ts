import { pen, type Pen } from "./pen";
import type { ShapeArgs, ShapeDefinition } from "./types";

export type Extra = Partial<Omit<ShapeDefinition, "name" | "draw" | "category">> & {
  /** Turn with the finder (args.rotation) so an asymmetric shape points the same way on all three. */
  rotates?: boolean;
};

/** Define a shape in unit coordinates of its box. */
export function unitShape(
  category: ShapeDefinition["category"],
  name: string,
  build: (p: Pen, args: ShapeArgs) => Pen,
  { rotates, ...extra }: Extra = {}
): ShapeDefinition {
  return {
    name,
    category,
    // Built-ins pass both decoders in tests/browser/scan.test.ts (see docs/SCAN_RESULTS.md).
    reliability: "high",
    draw: (a) => build(pen(a.x, a.y, a.size, rotates ? a.rotation : 0), a).toString(),
    ...extra
  };
}

export const dot = (name: string, build: (p: Pen, args: ShapeArgs) => Pen, extra?: Extra): ShapeDefinition =>
  unitShape("dot", name, build, extra);
