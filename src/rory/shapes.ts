/* The geometry she is built from: tapered limbs, a smooth tail and two-bone legs. */
import type { Pattern } from "./coat";
import { clamp, mix, type Point } from "./math";
import { GROUND, type Shape } from "./raster";

export type Disc = [x: number, y: number, radius: number];

const bounds = (discs: Disc[]): Shape["box"] => [
  Math.min(...discs.map((p) => p[0] - p[2])),
  Math.min(...discs.map((p) => p[1] - p[2])),
  Math.max(...discs.map((p) => p[0] + p[2])),
  Math.max(...discs.map((p) => p[1] + p[2])),
];

/** A tapered run through discs. No outline is drawn before `lineFrom` (0 to 1 along it). */
export function chain(discs: Disc[], pattern: Pattern, lineFrom = 0): Shape {
  const segments: { a: Disc; b: Disc; d: number; at: number; ux: number; uy: number }[] = [];
  let length = 0;
  for (let i = 0; i < discs.length - 1; i++) {
    const a = discs[i];
    const b = discs[i + 1];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 0.001;
    segments.push({ a, b, d, at: length, ux: (b[0] - a[0]) / d, uy: (b[1] - a[1]) / d });
    length += d;
  }
  return {
    box: bounds(discs),
    sample(x, y) {
      let nearest = 1.0001;
      let found: (typeof segments)[number] | undefined;
      let T = 0;
      let X = 0;
      let Y = 0;
      let R = 1;
      for (const g of segments) {
        const t = clamp(((x - g.a[0]) * g.ux + (y - g.a[1]) * g.uy) / g.d, 0, 1);
        const dx = x - g.a[0] - g.ux * t * g.d;
        const dy = y - g.a[1] - g.uy * t * g.d;
        const r = mix(g.a[2], g.b[2], t);
        const k = Math.sqrt(dx * dx + dy * dy) / r;
        if (k < nearest) {
          nearest = k;
          found = g;
          T = t;
          X = dx;
          Y = dy;
          R = r;
        }
      }
      if (!found) return null;
      const s = (found.at + T * found.d) / length;
      return {
        nx: X / R,
        ny: Y / R,
        mat: pattern(s, (X * -found.uy + Y * found.ux) / R),
        line: s >= lineFrom,
      };
    },
  };
}

/** Catmull-Rom curve from `start` through `points`, as `n + 1` discs. */
export function curve(
  start: Point,
  points: Point[],
  n: number,
  radius: (u: number) => number,
): Disc[] {
  const all = [start, ...points];
  const get = (j: number) => all[clamp(j, 0, all.length - 1)];
  const out: Disc[] = [];
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * (all.length - 1);
    const k = Math.min(all.length - 2, u | 0);
    const f = u - k;
    const at = (d: 0 | 1) =>
      0.5 *
      (2 * get(k)[d] +
        (get(k + 1)[d] - get(k - 1)[d]) * f +
        (2 * get(k - 1)[d] - 5 * get(k)[d] + 4 * get(k + 1)[d] - get(k + 2)[d]) * f * f +
        (3 * get(k)[d] - get(k - 1)[d] - 3 * get(k + 1)[d] + get(k + 2)[d]) * f ** 3);
    out.push([at(0), at(1), radius(i / n)]);
  }
  return out;
}

/** Two-bone reach from `root` towards `target`, never bending through the floor.
    `dir` picks which way the joint bends. */
export function reach(
  root: Point,
  target: Point,
  a: number,
  b: number,
  dir: 1 | -1,
): [joint: Point, end: Point] {
  let dx = target[0] - root[0];
  let dy = target[1] - root[1];
  let d = Math.hypot(dx, dy) || 0.01;
  const max = a + b - 0.15;
  if (d > max) {
    dx *= max / d;
    dy *= max / d;
    d = max;
  }
  const k = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const t = Math.atan2(dy, dx) + dir * Math.acos(k);
  return [
    [root[0] + Math.cos(t) * a, Math.min(GROUND - 3.2, root[1] + Math.sin(t) * a)],
    [root[0] + dx, root[1] + dy],
  ];
}
