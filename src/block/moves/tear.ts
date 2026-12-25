/* The arithmetic of tearing paper: cutting a shape along a line and giving it a ragged edge. */
import type { Point } from "../../rory/math";

/** Splits a polygon by the line through (x, y) with normal (nx, ny). */
export function cutPoly(shape: Point[], x: number, y: number, nx: number, ny: number) {
  const one: Point[] = [];
  const other: Point[] = [];
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    const s = (a[0] - x) * nx + (a[1] - y) * ny;
    const t = (b[0] - x) * nx + (b[1] - y) * ny;
    (s >= 0 ? one : other).push(a);
    if (s * t < 0) {
      const k = s / (s - t);
      const middle: Point = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      one.push(middle);
      other.push(middle);
    }
  });
  return [one, other].filter((p) => p.length > 2);
}

export const area = (shape: Point[]) =>
  Math.abs(
    shape.reduce((sum, a, i) => {
      const b = shape[(i + 1) % shape.length];
      return sum + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2,
  );

/** A slow wander, so no edge or claw line is ever quite straight. */
export function createBend(phases: [number, number, number, number]) {
  return (x: number, y: number): Point => [
    x + Math.sin(y * 0.012 + phases[0]) * 20 + Math.sin(y * 0.03 + phases[1]) * 4,
    y + Math.sin(x * 0.01 + phases[2]) * 20 + Math.sin(x * 0.027 + phases[3]) * 4,
  ];
}

/** The torn outline of a piece. Edges on the window's border stay outside the window. */
export function tornPath(
  shape: Point[],
  bend: (x: number, y: number) => Point,
  width: number,
  height: number,
) {
  const path = new Path2D();
  let started = false;
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 15));
    for (let j = 0; j < steps; j++) {
      const x = a[0] + ((b[0] - a[0]) * j) / steps;
      const y = a[1] + ((b[1] - a[1]) * j) / steps;
      let [u, v] = bend(x, y);
      u += Math.sin(x * 0.9 + y * 0.41) * 1.5;
      v += Math.sin(x * 0.53 - y * 0.77) * 1.5;
      if (x < 1) u = -30;
      if (x > width - 1) u = width + 30;
      if (y < 1) v = -30;
      if (y > height - 1) v = height + 30;
      path[started ? "lineTo" : "moveTo"](u, v);
      started = true;
    }
  });
  path.closePath();
  return path;
}
