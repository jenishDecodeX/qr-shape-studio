import type { Gradient } from "../../core/options";

export const SVG_NS = "http://www.w3.org/2000/svg";

export interface PaintArgs {
  gradient?: Gradient;
  color?: string;
  additionalRotation: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Id prefix; the clip path is `${name}-clip`, the gradient `${name}-grad`. */
  name: string;
}

/**
 * Painted rectangle clipped to a layer's shapes. Ported from qr-code-styling's QRSVG._createColor (MIT)
 * so a repainted layer is pixel-identical to what qr-code-styling would draw.
 * Returns the rect (to insert into the SVG) and the gradient element (for <defs>), if any.
 */
export function createPaint(doc: Document, a: PaintArgs): { rect: SVGElement; gradient?: SVGElement } {
  const { x, y, width, height } = a;
  const rect = doc.createElementNS(SVG_NS, "rect");
  rect.setAttribute("x", String(x));
  rect.setAttribute("y", String(y));
  rect.setAttribute("width", String(width));
  rect.setAttribute("height", String(height));
  rect.setAttribute("clip-path", `url('#${a.name}-clip')`);

  const g = a.gradient;
  if (!g) {
    if (a.color) rect.setAttribute("fill", a.color);
    return { rect };
  }

  let gradient: SVGElement;
  if (g.type === "radial") {
    const size = Math.max(width, height);
    gradient = doc.createElementNS(SVG_NS, "radialGradient");
    gradient.setAttribute("fx", String(x + width / 2));
    gradient.setAttribute("fy", String(y + height / 2));
    gradient.setAttribute("cx", String(x + width / 2));
    gradient.setAttribute("cy", String(y + height / 2));
    gradient.setAttribute("r", String(size / 2));
  } else {
    const rotation = ((g.rotation || 0) + a.additionalRotation) % (2 * Math.PI);
    const pos = (rotation + 2 * Math.PI) % (2 * Math.PI);
    let x0 = x + width / 2;
    let y0 = y + height / 2;
    let x1 = x0;
    let y1 = y0;
    if ((pos >= 0 && pos <= 0.25 * Math.PI) || (pos > 1.75 * Math.PI && pos <= 2 * Math.PI)) {
      x0 -= width / 2;
      y0 -= (height / 2) * Math.tan(rotation);
      x1 += width / 2;
      y1 += (height / 2) * Math.tan(rotation);
    } else if (pos > 0.25 * Math.PI && pos <= 0.75 * Math.PI) {
      y0 -= height / 2;
      x0 -= width / 2 / Math.tan(rotation);
      y1 += height / 2;
      x1 += width / 2 / Math.tan(rotation);
    } else if (pos > 0.75 * Math.PI && pos <= 1.25 * Math.PI) {
      x0 += width / 2;
      y0 += (height / 2) * Math.tan(rotation);
      x1 -= width / 2;
      y1 -= (height / 2) * Math.tan(rotation);
    } else if (pos > 1.25 * Math.PI && pos <= 1.75 * Math.PI) {
      y0 += height / 2;
      x0 += width / 2 / Math.tan(rotation);
      y1 -= height / 2;
      x1 -= width / 2 / Math.tan(rotation);
    }
    gradient = doc.createElementNS(SVG_NS, "linearGradient");
    gradient.setAttribute("x1", String(Math.round(x0)));
    gradient.setAttribute("y1", String(Math.round(y0)));
    gradient.setAttribute("x2", String(Math.round(x1)));
    gradient.setAttribute("y2", String(Math.round(y1)));
  }
  gradient.setAttribute("id", `${a.name}-grad`);
  gradient.setAttribute("gradientUnits", "userSpaceOnUse");
  for (const stop of g.colorStops) {
    const s = doc.createElementNS(SVG_NS, "stop");
    s.setAttribute("offset", `${100 * Number(stop.offset)}%`);
    s.setAttribute("stop-color", stop.color);
    gradient.appendChild(s);
  }
  rect.setAttribute("fill", `url('#${a.name}-grad')`);
  return { rect, gradient };
}
