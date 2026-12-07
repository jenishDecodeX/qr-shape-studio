import {
  STANDARD_CORNER_DOT_TYPES,
  STANDARD_CORNER_SQUARE_TYPES,
  STANDARD_DOT_TYPES,
  type ShapeCategory
} from "../core/options";
import type { ShapeDefinition, ShapeInfo } from "./types";
import { dotShapes } from "./dots";
import { finderShapes } from "./finder";

const CATEGORIES: ShapeCategory[] = ["dot", "cornerSquare", "cornerDot"];

const STANDARD: Record<ShapeCategory, readonly string[]> = {
  dot: STANDARD_DOT_TYPES,
  cornerSquare: STANDARD_CORNER_SQUARE_TYPES,
  cornerDot: STANDARD_CORNER_DOT_TYPES
};

const registry: Record<ShapeCategory, Map<string, ShapeDefinition>> = {
  dot: new Map(),
  cornerSquare: new Map(),
  cornerDot: new Map()
};
const builtInNames = new Set<string>();

for (const def of [...dotShapes, ...finderShapes]) {
  registry[def.category].set(def.name, def);
  builtInNames.add(`${def.category}:${def.name}`);
}

const NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** True when qr-code-styling draws this type itself. */
export function isStandardShape(category: ShapeCategory, name: string): boolean {
  return STANDARD[category].includes(name);
}

export function getShape(category: ShapeCategory, name: string): ShapeDefinition | undefined {
  return registry[category].get(name);
}

export function hasShape(category: ShapeCategory, name: string): boolean {
  return isStandardShape(category, name) || registry[category].has(name);
}

/** Add a shape. Throws a descriptive Error for invalid or duplicate definitions. */
export function registerShape(def: ShapeDefinition): void {
  if (!def || typeof def !== "object") throw new Error("registerShape: expected a shape definition object.");
  if (!CATEGORIES.includes(def.category)) {
    throw new Error(`registerShape: category must be one of ${CATEGORIES.join(", ")} (got "${String(def.category)}").`);
  }
  if (typeof def.name !== "string" || !NAME.test(def.name)) {
    throw new Error(`registerShape: name must be kebab-case, e.g. "my-shape" (got "${String(def.name)}").`);
  }
  if (typeof def.draw !== "function") throw new Error(`registerShape: "${def.name}" needs a draw(args) function.`);
  if (def.fillRule && def.fillRule !== "nonzero" && def.fillRule !== "evenodd") {
    throw new Error(`registerShape: fillRule must be "nonzero" or "evenodd".`);
  }
  if (hasShape(def.category, def.name)) {
    throw new Error(`registerShape: a ${def.category} shape named "${def.name}" already exists.`);
  }
  // Catch broken renderers now rather than mid-render.
  const probe = def.draw({ x: 0, y: 0, size: 10, row: 0, col: 0, scale: 1, rotation: 0, getNeighbor: () => false });
  if (typeof probe !== "string" || !/^\s*[Mm]/.test(probe)) {
    throw new Error(`registerShape: "${def.name}".draw() must return SVG path data starting with "M".`);
  }
  registry[def.category].set(def.name, { ...def });
}

/** Remove a custom shape. Built-in and qr-code-styling shapes cannot be removed. Returns whether one was removed. */
export function unregisterShape(category: ShapeCategory, name: string): boolean {
  if (isStandardShape(category, name) || builtInNames.has(`${category}:${name}`)) {
    throw new Error(`unregisterShape: "${name}" is a built-in ${category} shape and cannot be removed.`);
  }
  return registry[category].delete(name);
}

const labelOf = (name: string): string => name.replace(/(^|-)([a-z])/g, (_, sep, c) => (sep ? " " : "") + c.toUpperCase());

/** Every shape usable for a category (or all categories), standard ones first. */
export function getAvailableShapes(category?: ShapeCategory): ShapeInfo[] {
  const cats = category ? [category] : CATEGORIES;
  return cats.flatMap((cat) => [
    ...STANDARD[cat].map((name): ShapeInfo => ({ name, category: cat, label: labelOf(name), source: "qr-code-styling" })),
    ...[...registry[cat].values()].map(
      (d): ShapeInfo => ({
        name: d.name,
        category: cat,
        label: d.label ?? labelOf(d.name),
        source: builtInNames.has(`${cat}:${d.name}`) ? "built-in" : "custom",
        reliability: d.reliability
      })
    )
  ]);
}
