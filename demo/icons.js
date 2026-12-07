// Shape icons drawn with the real shape renderers (shared by the playground and the gallery).
(() => {
const { getShape } = window.QRShapeStudioLib;
const NS = "http://www.w3.org/2000/svg";

// A small module pattern so connected shapes show how they join.
const PATTERN = [
  [1, 1, 0],
  [0, 1, 1],
  [1, 1, 0]
];

/** SVG icon for a shape, or null for qr-code-styling's own types (shown as text). */
window.shapeIcon = function shapeIcon(category, name) {
  const def = getShape(category, name);
  if (!def) return null;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 30 30");
  svg.setAttribute("aria-hidden", "true");
  const add = (d, rule, transform) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "#111827");
    if (rule) p.setAttribute("fill-rule", rule);
    if (transform) p.setAttribute("transform", transform);
    svg.appendChild(p);
  };
  const base = { row: 0, col: 0, scale: 1, rotation: 0, getNeighbor: () => false };
  if (category === "dot") {
    const on = (r, c) => !!PATTERN[r]?.[c];
    PATTERN.forEach((cells, r) =>
      cells.forEach((v, c) => {
        if (v) add(def.draw({ ...base, x: c * 10, y: r * 10, size: 10, row: r, col: c, getNeighbor: (dx, dy) => on(r + dy, c + dx) }));
      })
    );
  } else if (category === "cornerSquare") {
    add(def.draw({ ...base, x: 1, y: 1, size: 28 }), def.fillRule);
  } else {
    add(def.draw({ ...base, x: 6, y: 6, size: 18 }));
  }
  return svg;
};
})();
