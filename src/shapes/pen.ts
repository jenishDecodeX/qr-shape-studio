/**
 * Tiny SVG path builder. Shapes are written in unit coordinates (0–1 inside their box) and the pen
 * maps them onto the real box, so every shape works at any module size.
 */
export type Point = [number, number];

const r = (n: number): number => Math.round(n * 1000) / 1000;

export class Pen {
  private d = "";
  private cos: number;
  private sin: number;

  /**
   * `rotation` (radians, clockwise on screen) turns the drawing about the box centre. It's applied to the
   * coordinates rather than as an SVG transform: Chromium drops the evenodd hole of a rotated child in a
   * multi-child <clipPath>.
   */
  constructor(private x: number, private y: number, private s: number, rotation = 0) {
    this.cos = Math.round(Math.cos(rotation) * 1e9) / 1e9;
    this.sin = Math.round(Math.sin(rotation) * 1e9) / 1e9;
  }

  private P(u: number, v: number): string {
    const du = u - 0.5;
    const dv = v - 0.5;
    const ru = 0.5 + du * this.cos - dv * this.sin;
    const rv = 0.5 + du * this.sin + dv * this.cos;
    return `${r(this.x + ru * this.s)} ${r(this.y + rv * this.s)}`;
  }

  M(u: number, v: number): this {
    this.d += `M${this.P(u, v)}`;
    return this;
  }
  L(u: number, v: number): this {
    this.d += `L${this.P(u, v)}`;
    return this;
  }
  Q(u1: number, v1: number, u: number, v: number): this {
    this.d += `Q${this.P(u1, v1)} ${this.P(u, v)}`;
    return this;
  }
  C(u1: number, v1: number, u2: number, v2: number, u: number, v: number): this {
    this.d += `C${this.P(u1, v1)} ${this.P(u2, v2)} ${this.P(u, v)}`;
    return this;
  }
  /** Circular arc with radius `rad` (unit), SVG large-arc / sweep flags (rotation keeps both valid). */
  A(rad: number, large: 0 | 1, sweep: 0 | 1, u: number, v: number): this {
    const R = r(rad * this.s);
    this.d += `A${R} ${R} 0 ${large} ${sweep} ${this.P(u, v)}`;
    return this;
  }
  Z(): this {
    this.d += "Z";
    return this;
  }

  poly(points: Point[]): this {
    points.forEach(([u, v], i) => (i ? this.L(u, v) : this.M(u, v)));
    return this.Z();
  }

  /** Clockwise circle, so several circles in one path union under the nonzero rule. */
  circle(cu: number, cv: number, rad: number): this {
    return this.M(cu - rad, cv).A(rad, 1, 1, cu + rad, cv).A(rad, 1, 1, cu - rad, cv).Z();
  }

  /** Clockwise rectangle with per-corner radii [topLeft, topRight, bottomRight, bottomLeft]. */
  roundRect(u: number, v: number, w: number, h: number, [tl, tr, br, bl]: [number, number, number, number]): this {
    this.M(u + tl, v).L(u + w - tr, v);
    if (tr) this.A(tr, 0, 1, u + w, v + tr);
    this.L(u + w, v + h - br);
    if (br) this.A(br, 0, 1, u + w - br, v + h);
    this.L(u + bl, v + h);
    if (bl) this.A(bl, 0, 1, u, v + h - bl);
    this.L(u, v + tl);
    if (tl) this.A(tl, 0, 1, u + tl, v);
    return this.Z();
  }

  toString(): string {
    return this.d;
  }
}

export const pen = (x: number, y: number, size: number, rotation = 0): Pen => new Pen(x, y, size, rotation);

/** Regular polygon points (clockwise on screen). `rotation` in radians, 0 = first vertex on the right. */
export function regular(n: number, radius: number, rotation = -Math.PI / 2, cu = 0.5, cv = 0.5): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const a = rotation + (i * 2 * Math.PI) / n;
    return [cu + radius * Math.cos(a), cv + radius * Math.sin(a)] as Point;
  });
}

/** Star outline (not self-intersecting) with `n` points. */
export function star(n: number, outer: number, inner: number, cu = 0.5, cv = 0.5): Point[] {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    const rad = i % 2 ? inner : outer;
    return [cu + rad * Math.cos(a), cv + rad * Math.sin(a)] as Point;
  });
}

/** Superellipse |x|^p + |y|^p = r^p, sampled. */
export function superellipse(radius: number, p = 4, steps = 48, cu = 0.5, cv = 0.5): Point[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i * 2 * Math.PI) / steps;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [
      cu + radius * Math.sign(c) * Math.pow(Math.abs(c), 2 / p),
      cv + radius * Math.sign(s) * Math.pow(Math.abs(s), 2 / p)
    ] as Point;
  });
}

/** Closed outline with radius varying by angle: r(θ). */
export function polar(radiusAt: (a: number) => number, steps = 96, cu = 0.5, cv = 0.5): Point[] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i * 2 * Math.PI) / steps;
    const rad = radiusAt(a);
    return [cu + rad * Math.cos(a), cv + rad * Math.sin(a)] as Point;
  });
}

export const diamond = (half: number, cu = 0.5, cv = 0.5): Point[] => [
  [cu, cv - half],
  [cu + half, cv],
  [cu, cv + half],
  [cu - half, cv]
];

/** Heart filling a unit box, center (0.5, 0.5) inside. */
export function heart(p: Pen): Pen {
  return p
    .M(0.5, 0.94)
    .C(0.22, 0.74, 0.02, 0.54, 0.02, 0.32)
    .C(0.02, 0.14, 0.16, 0.04, 0.3, 0.04)
    .C(0.4, 0.04, 0.47, 0.1, 0.5, 0.18)
    .C(0.53, 0.1, 0.6, 0.04, 0.7, 0.04)
    .C(0.84, 0.04, 0.98, 0.14, 0.98, 0.32)
    .C(0.98, 0.54, 0.78, 0.74, 0.5, 0.94)
    .Z();
}
