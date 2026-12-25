/* One camera for everything standing on the floor, so boards, rug and furniture agree.
   X runs from the middle of the room, Y up from the floor, Z out from the back wall. */
import type { View } from "../view";
import { canvas, type Context, context, disc, dot, outline, type Ramp } from "./pixels";

const DEPTH = 600;
type Point = [number, number];

export function createCamera(view: View, onto: Context) {
  const { roomWidth: width, roomHeight: height, floorY } = view;
  const centre = width / 2;
  const horizon = Math.round(floorY * 0.2);
  const eye = floorY - horizon;
  const scale = (z: number) => DEPTH / (DEPTH - z);
  const point = (x: number, y: number, z: number): Point => {
    const s = scale(z);
    return [centre + x * s, horizon + (eye - y) * s];
  };
  /** The spot (X, Z) seen at a pixel, on a surface `y` above the floor. */
  const floorAt = (px: number, py: number, y = 0): Point => {
    const s = (py + 0.5 - horizon) / (eye - y);
    return [(px + 0.5 - centre) / s, DEPTH * (1 - 1 / s)];
  };

  function poly(c: Context, fill: string, points: Point[]) {
    const top = Math.floor(Math.min(...points.map((p) => p[1])));
    const bottom = Math.ceil(Math.max(...points.map((p) => p[1])));
    c.fillStyle = fill;
    for (let row = top; row < bottom; row++) {
      const y = row + 0.5;
      const hits = points.flatMap((a, i) => {
        const b = points[(i + 1) % points.length];
        return a[1] <= y !== b[1] <= y ? [a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])] : [];
      });
      hits.sort((a, b) => a - b);
      for (let i = 0; i < hits.length; i += 2) {
        const left = Math.round(hits[i]);
        const right = Math.round(hits[i + 1]);
        if (right > left) c.fillRect(left, row, right - left, 1);
      }
    }
  }

  function line(c: Context, fill: string, a: Point, b: Point) {
    const steps = Math.ceil(Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]))) || 1;
    for (let i = 0; i <= steps; i++)
      dot(c, fill, a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps);
  }

  /** A box: top, the side facing the middle of the room, then the front.
      Returns the front face as [x, y, width, height]. */
  function box(
    c: Context,
    [x1, x2]: Point,
    [y1, y2]: Point,
    [z1, z2]: Point,
    ramp: Ramp,
  ): [number, number, number, number] {
    const p = point;
    const lid = y2 < eye ? y2 : y1;
    poly(c, ramp[y2 < eye ? 3 : 0], [
      p(x1, lid, z1),
      p(x2, lid, z1),
      p(x2, lid, z2),
      p(x1, lid, z2),
    ]);
    if (x2 < 0) poly(c, ramp[1], [p(x2, y2, z2), p(x2, y2, z1), p(x2, y1, z1), p(x2, y1, z2)]);
    if (x1 > 0) poly(c, ramp[1], [p(x1, y2, z2), p(x1, y2, z1), p(x1, y1, z1), p(x1, y1, z2)]);
    poly(c, ramp[2], [p(x1, y2, z2), p(x2, y2, z2), p(x2, y1, z2), p(x1, y1, z2)]);
    line(c, ramp[4], p(x1, y2, z2), p(x2, y2, z2));
    const a = p(x1, y2, z2);
    const b = p(x2, y1, z2);
    return [Math.round(a[0]), Math.round(a[1]), Math.round(b[0] - a[0]), Math.round(b[1] - a[1])];
  }

  /** An upright cylinder, with the ellipse you would really see on top. */
  function drum(
    c: Context,
    [x, z]: Point,
    radius: number,
    [y1, y2]: Point,
    ramp: Ramp,
    rope = false,
  ): [number, number, number] {
    const [cx, top] = point(x, y2, z);
    const bottom = point(x, y1, z)[1];
    const r = radius * scale(z);
    const tilt = (r * (eye - y2)) / DEPTH;
    const base = (r * (eye - y1)) / DEPTH;
    for (let i = -Math.round(r); i < Math.round(r); i++) {
      const t = (i + r) / (2 * r);
      const curve = Math.sqrt(Math.max(0, 1 - (i / r) ** 2));
      const tone = t < 0.14 ? 2 : t < 0.42 ? 4 : t < 0.68 ? 3 : t < 0.88 ? 2 : 1;
      dot(c, ramp[tone], cx + i, top, 1, bottom - top + curve * base);
      if (rope)
        for (let j = 3; j < bottom - top; j += 4)
          dot(c, ramp[Math.max(0, tone - 1)], cx + i, top + j + curve * 2);
    }
    if (tilt > 0.6) disc(c, ramp[3], cx, top, r, Math.max(1, tilt));
    return [cx, top, r];
  }

  /** Paints an object with a dark outline round it. */
  function thing(paint: (c: Context) => void) {
    const layer = canvas(width, height);
    const c = context(layer);
    paint(c);
    onto.drawImage(layer, 0, 0);
    outline(c, onto, width, height);
  }

  /** A soft shadow on the floor under something. */
  function shade(x: number, z: number, rx: number, rz: number, alpha: number) {
    onto.fillStyle = `rgba(60,28,16,${alpha / 2})`;
    for (let py = floorY; py < height; py++)
      for (let px = 0; px < width; px++) {
        const [u, v] = floorAt(px, py);
        const q = ((u - x) / rx) ** 2 + ((v - z) / rz) ** 2;
        if (q < 1) onto.fillRect(px, py, 1, 1);
        if (q < 0.62) onto.fillRect(px, py, 1, 1);
      }
  }

  return { centre, horizon, eye, scale, point, floorAt, box, drum, thing, shade };
}

export type Camera = ReturnType<typeof createCamera>;
