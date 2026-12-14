import type { Options, CornerOptions, Paint } from "../../core/options";
import { getShape, isStandardShape } from "../../shapes/registry";
import type { ShapeDefinition } from "../../shapes/types";
import { alignmentModules } from "../../utils/alignment";
import { createPaint, SVG_NS } from "./paint";

/**
 * Fully transparent marker colours. qr-code-styling paints each layer with
 * `<rect fill="COLOR" clip-path="url(#id)">` over a `<clipPath id>` holding that layer's shapes.
 * Giving every layer its own marker lets us find the layer's geometry in the finished SVG, then
 * replace the shapes and repaint with the user's real colour. If anything is left over it stays invisible.
 */
export const SENTINEL = {
  dots: "rgba(1, 2, 3, 0)",
  cornersSquare: "rgba(1, 2, 4, 0)",
  cornersDot: "rgba(1, 2, 5, 0)"
} as const;

export interface Layer {
  /** Custom shape to draw, or undefined to keep qr-code-styling's own shapes. */
  shape?: ShapeDefinition;
}

export interface ComposePlan {
  dots: Layer;
  cornersSquare: Layer;
  cornersDot: Layer;
}

interface Marked {
  rect: Element;
  clip: Element;
  x: number;
  y: number;
  size: number;
}

let renderId = 0;

const num = (el: Element, attr: string): number => Number(el.getAttribute(attr));

function findLayer(svg: SVGElement, color: string): Marked[] {
  const clips = new Map<string, Element>();
  svg.querySelectorAll("clipPath").forEach((c) => clips.set(c.getAttribute("id") || "", c));
  const out: Marked[] = [];
  svg.querySelectorAll("rect").forEach((rect) => {
    if (rect.getAttribute("fill") !== color) return;
    const id = /url\(['"]?#([^'")]+)/.exec(rect.getAttribute("clip-path") || "")?.[1];
    const clip = id ? clips.get(id) : undefined;
    if (!clip) return;
    out.push({ rect, clip, x: num(rect, "x"), y: num(rect, "y"), size: num(rect, "width") });
  });
  return out;
}

function shapeElement(doc: Document, def: ShapeDefinition, d: string): Element {
  const path = doc.createElementNS(SVG_NS, "path");
  path.setAttribute("d", d);
  if (def.fillRule === "evenodd") path.setAttribute("clip-rule", "evenodd");
  return path;
}

const hasPaint = (p?: Paint): boolean => !!(p?.color || p?.gradient);

/**
 * Rebuild the dots and finder layers of a qr-code-styling SVG that was drawn with SENTINEL colours.
 * `options` are the user's options (real colours, custom type names).
 */
export function compose(svg: SVGElement, options: Options, plan: ComposePlan): void {
  const doc = svg.ownerDocument;
  const defs = svg.querySelector("defs");
  const [dots] = findLayer(svg, SENTINEL.dots);
  const squares = findLayer(svg, SENTINEL.cornersSquare);
  const centres = findLayer(svg, SENTINEL.cornersDot);
  if (!defs || !dots || squares.length !== 3 || centres.length !== 3) {
    throw new Error(
      "qr-shape-studio: the rendering engine produced an SVG layout the shape composer does not recognise."
    );
  }

  // Geometry comes from what qr-code-styling actually drew: finder frames are 7 modules wide.
  const topLeft = squares.reduce((a, b) => (b.x + b.y < a.x + a.y ? b : a));
  const dotSize = topLeft.size / 7;
  const eps = dotSize / 2;
  const rotationOf = (m: Marked): number => (m.x > topLeft.x + eps ? Math.PI / 2 : m.y > topLeft.y + eps ? -Math.PI / 2 : 0);
  // qr-code-styling's drawing order: top-left, top-right, bottom-left.
  const order = (m: Marked): number => (m.x > topLeft.x + eps ? 1 : m.y > topLeft.y + eps ? 2 : 0);
  squares.sort((a, b) => order(a) - order(b));

  const id = `qrp-${renderId++}`;
  const width = Number(svg.getAttribute("width"));
  const height = Number(svg.getAttribute("height"));
  const anchor = dots.rect;

  const newClip = (name: string): Element => {
    const clip = doc.createElementNS(SVG_NS, "clipPath");
    clip.setAttribute("id", `${name}-clip`);
    defs.appendChild(clip);
    return clip;
  };
  const paint = (name: string, p: Paint, rotation: number, x: number, y: number, w: number, h: number): Element => {
    const clip = newClip(name);
    const { rect, gradient } = createPaint(doc, {
      name,
      color: p.color,
      gradient: p.gradient,
      additionalRotation: rotation,
      x,
      y,
      width: w,
      height: h
    });
    if (gradient) defs.appendChild(gradient);
    svg.insertBefore(rect, anchor);
    return clip;
  };
  const moveChildren = (from: Element, to: Element): void => {
    while (from.firstChild) to.appendChild(from.firstChild);
  };

  // ── dots ──
  const dotsClip = paint(`${id}-dots`, options.dotsOptions ?? {}, 0, 0, 0, width, height);
  if (plan.dots.shape) {
    const topRight = squares[1];
    const count = Math.round((topRight.x - topLeft.x) / dotSize) + 7;
    // Alignment patterns take the dot shape like every other module, unless the caller asks for plain squares.
    const keepSquare = options.dotsOptions?.squareAlignmentPatterns === true ? alignmentModules(count) : new Set<string>();
    drawDots(doc, dots.clip, dotsClip, plan.dots.shape, topLeft.x, topLeft.y, dotSize, options.dotsOptions?.scale, keepSquare);
  } else {
    moveChildren(dots.clip, dotsClip);
  }

  // ── finders: same colour inheritance as qr-code-styling (frame → dots, centre → frame) ──
  const cs: CornerOptions = options.cornersSquareOptions ?? {};
  const cd: CornerOptions = options.cornersDotOptions ?? {};
  squares.forEach((sq, i) => {
    const rotation = rotationOf(sq);
    const centre = centres.find((c) => Math.abs(c.x - 2 * dotSize - sq.x) < eps && Math.abs(c.y - 2 * dotSize - sq.y) < eps);
    if (!centre) throw new Error("qr-shape-studio: could not match finder centre to its frame.");

    const framePaint = (name: string): Element =>
      hasPaint(cs) ? paint(name, cs, rotation, sq.x, sq.y, sq.size, sq.size) : dotsClip;
    const centrePaint = (inherited: () => Element): Element =>
      hasPaint(cd) ? paint(`${id}-cd${i}`, cd, rotation, centre.x, centre.y, centre.size, centre.size) : inherited();

    let frameClip: Element;
    let centreClip: Element;
    if (!plan.cornersSquare.shape) {
      frameClip = framePaint(`${id}-cs${i}`);
      centreClip = centrePaint(() => frameClip);
    } else {
      // A custom frame (a path with a hole) gets a clip path to itself, painted the same way. Chromium fills the
      // hole of such a path when it is the first of several clip-path children and doesn't start at the top-left.
      frameClip = hasPaint(cs)
        ? framePaint(`${id}-csf${i}`)
        : paint(`${id}-csf${i}`, options.dotsOptions ?? {}, 0, 0, 0, width, height);
      centreClip = centrePaint(() => framePaint(`${id}-cs${i}`));
    }
    placeFinder(doc, sq, frameClip, plan.cornersSquare.shape, rotation);
    placeFinder(doc, centre, centreClip, plan.cornersDot.shape, rotation);
  });

  // Drop the marker layers.
  for (const m of [dots, ...squares, ...centres]) {
    m.rect.remove();
    m.clip.remove();
  }
}

function placeFinder(doc: Document, m: Marked, target: Element, shape: ShapeDefinition | undefined, rotation: number): void {
  if (!shape) {
    while (m.clip.firstChild) target.appendChild(m.clip.firstChild);
    return;
  }
  const d = shape.draw({ x: m.x, y: m.y, size: m.size, row: 0, col: 0, scale: 1, rotation, getNeighbor: () => false });
  target.appendChild(shapeElement(doc, shape, d));
}

/**
 * Replace qr-code-styling's square modules with a custom shape. The module list is read from what it drew,
 * so logo hiding (`hideBackgroundDots`) and the decorative dots of `shape: "circle"` are kept exactly.
 */
function drawDots(
  doc: Document,
  source: Element,
  target: Element,
  shape: ShapeDefinition,
  originX: number,
  originY: number,
  dotSize: number,
  scaleOption: number | undefined,
  keepSquare: Set<string>
): void {
  const scale = Math.min(1, Math.max(0.5, Number(scaleOption ?? 1) || 1));
  const modules: [number, number][] = [];
  const set = new Set<string>();
  source.querySelectorAll("rect").forEach((el) => {
    const col = Math.round((num(el, "x") - originX) / dotSize);
    const row = Math.round((num(el, "y") - originY) / dotSize);
    modules.push([col, row]);
    set.add(`${col},${row}`);
  });
  if (!modules.length && source.childElementCount) {
    throw new Error("qr-shape-studio: expected square modules from qr-code-styling, found other elements.");
  }

  for (const [col, row] of modules) {
    const x = originX + col * dotSize;
    const y = originY + row * dotSize;
    if (keepSquare.has(`${col},${row}`)) {
      // squareAlignmentPatterns: true keeps them square for strict decoders such as jsQR.
      const square = doc.createElementNS(SVG_NS, "rect");
      square.setAttribute("x", String(x));
      square.setAttribute("y", String(y));
      square.setAttribute("width", String(dotSize));
      square.setAttribute("height", String(dotSize));
      target.appendChild(square);
      continue;
    }
    const inset = shape.connected ? 0 : ((1 - scale) * dotSize) / 2;
    const size = shape.connected ? dotSize : dotSize * scale;
    const d = shape.draw({
      x: x + inset,
      y: y + inset,
      size,
      row,
      col,
      scale,
      rotation: 0,
      getNeighbor: (dx, dy) => set.has(`${col + dx},${row + dy}`)
    });
    target.appendChild(shapeElement(doc, shape, d));
  }
}

/** Fill in the centre a frame needs when the user left `cornersDotOptions.type` unset. */
export function effectiveOptions(options: Options): Options {
  const frame = options.cornersSquareOptions?.type;
  const centres = frame ? getShape("cornerSquare", frame)?.compatibleCentres : undefined;
  if (!centres?.length || options.cornersDotOptions?.type) return options;
  return { ...options, cornersDotOptions: { ...options.cornersDotOptions, type: centres[0] } };
}

/** Decide which layers get a custom shape. Throws for unknown names. */
export function planFor(options: Options): ComposePlan | undefined {
  const layer = (category: "dot" | "cornerSquare" | "cornerDot", type?: string): Layer => {
    if (!type || isStandardShape(category, type)) return {};
    const shape = getShape(category, type);
    if (!shape) throw new Error(`qr-shape-studio: unknown ${category} shape "${type}". See getAvailableShapes("${category}").`);
    return { shape };
  };
  const plan: ComposePlan = {
    dots: layer("dot", options.dotsOptions?.type),
    cornersSquare: layer("cornerSquare", options.cornersSquareOptions?.type),
    cornersDot: layer("cornerDot", options.cornersDotOptions?.type)
  };
  return plan.dots.shape || plan.cornersSquare.shape || plan.cornersDot.shape ? plan : undefined;
}
