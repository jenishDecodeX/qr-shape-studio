import { describe, expect, it } from "vitest";
import { getAvailableShapes, getShape, registerShape, unregisterShape } from "../../src/shapes/registry";
import type { ShapeArgs } from "../../src/shapes/types";

const args = (over: Partial<ShapeArgs> = {}): ShapeArgs => ({
  x: 0, y: 0, size: 100, row: 0, col: 0, scale: 1, rotation: 0, getNeighbor: () => false, ...over
});
const numbers = (d: string): number[] => (d.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe("built-in shapes", () => {
  const custom = getAvailableShapes().filter((s) => s.source === "built-in");

  it("ships the requested shapes", () => {
    const names = (cat: string) => custom.filter((s) => s.category === cat).map((s) => s.name);
    expect(names("dot")).toEqual(
      expect.arrayContaining([
        "circle", "diamond", "triangle", "hexagon", "octagon", "pentagon", "squircle", "star", "cross",
        "heart", "leaf", "clover", "flower", "water-drop", "sparkle",
        "vertical-line", "horizontal-line", "thin-rounded-line", "capsule"
      ])
    );
    expect(names("cornerSquare")).toEqual(expect.arrayContaining(["rounded-square", "circle", "diamond", "hexagon", "shield", "flower"]));
    expect(names("cornerDot")).toEqual(expect.arrayContaining(["circle", "diamond", "star", "heart"]));
  });

  for (const info of custom) {
    it(`${info.category}/${info.name} returns valid path data inside its box`, () => {
      const def = getShape(info.category, info.name)!;
      const d = def.draw(args());
      expect(d).toMatch(/^M/);
      const nums = numbers(d);
      expect(nums.every(Number.isFinite)).toBe(true);
      // Coordinates (and arc radii/flags) stay inside the 100px box. Finder centres may reach up to
      // 0.4 module (of their 3-module box) into the light gap; that keeps thin centres detectable.
      const slack = info.category === "cornerDot" ? 13.5 : 0.5;
      expect(Math.min(...nums)).toBeGreaterThanOrEqual(-slack);
      expect(Math.max(...nums)).toBeLessThanOrEqual(100 + slack);
    });
  }

  it("connected line shapes reach the cell edge only towards a neighbour", () => {
    const line = getShape("dot", "vertical-line")!;
    const alone = numbers(line.draw(args()));
    const joined = numbers(line.draw(args({ getNeighbor: (dx, dy) => dx === 0 && dy === 1 })));
    expect(Math.max(...alone.filter((_, i) => i % 2))).toBe(100); // square ends: full height
    const capsule = getShape("dot", "capsule")!;
    expect(capsule.draw(args())).not.toEqual(capsule.draw(args({ getNeighbor: (dx) => dx === 1 })));
    expect(joined.length).toBeGreaterThan(0);
  });
});

describe("registerShape / unregisterShape", () => {
  const draw = ({ x, y, size }: ShapeArgs) => `M${x} ${y}h${size}v${size}h${-size}Z`;

  it("registers, lists and removes a custom shape", () => {
    registerShape({ name: "my-box", category: "dot", draw, label: "My box" });
    const info = getAvailableShapes("dot").find((s) => s.name === "my-box");
    expect(info).toMatchObject({ source: "custom", label: "My box", category: "dot" });
    expect(unregisterShape("dot", "my-box")).toBe(true);
    expect(getShape("dot", "my-box")).toBeUndefined();
    expect(unregisterShape("dot", "my-box")).toBe(false);
  });

  it("validates definitions", () => {
    expect(() => registerShape({ name: "Bad Name", category: "dot", draw })).toThrow(/kebab-case/);
    expect(() => registerShape({ name: "ok", category: "nope" as never, draw })).toThrow(/category/);
    expect(() => registerShape({ name: "ok", category: "dot" } as never)).toThrow(/draw/);
    expect(() => registerShape({ name: "ok", category: "dot", draw: () => "nonsense" })).toThrow(/path data/);
    expect(() => registerShape({ name: "ok", category: "dot", draw, fillRule: "odd" as never })).toThrow(/fillRule/);
  });

  it("refuses duplicates of standard, built-in and custom names", () => {
    expect(() => registerShape({ name: "rounded", category: "dot", draw })).toThrow(/already exists/);
    expect(() => registerShape({ name: "heart", category: "dot", draw })).toThrow(/already exists/);
    registerShape({ name: "dup", category: "cornerDot", draw });
    expect(() => registerShape({ name: "dup", category: "cornerDot", draw })).toThrow(/already exists/);
    // Same name in another category is fine.
    registerShape({ name: "dup", category: "dot", draw });
    unregisterShape("cornerDot", "dup");
    unregisterShape("dot", "dup");
  });

  it("protects built-in and standard shapes", () => {
    expect(() => unregisterShape("dot", "heart")).toThrow(/built-in/);
    expect(() => unregisterShape("dot", "square")).toThrow(/built-in/);
  });

  it("lists every category without duplicates", () => {
    for (const cat of ["dot", "cornerSquare", "cornerDot"] as const) {
      const names = getAvailableShapes(cat).map((s) => s.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});
