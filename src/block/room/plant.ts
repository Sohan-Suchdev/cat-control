/* A rubber plant: every leaf is its own outlined shape, stacked back to front on one stem. */
import { type Context, cutout, dot, type Ramp, RAMP } from "./pixels";

const WIDTH = 78;
const HEIGHT = 98;
/** Where the stem leaves the soil. */
const X0 = 39;
const Y0 = 74;

/** A leaf growing from (bx, by) at `degrees`. Those at the back are a shade darker. */
function leaf(
  c: Context,
  [bx, by, degrees, length, width]: readonly [number, number, number, number, number],
  back = false,
) {
  const green = RAMP.leaf;
  const angle = (degrees * Math.PI) / 180;
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const halfAt = (t: number) =>
    t < 0 || t > 1 ? -1 : width * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.8);

  /** How far along and across the leaf a pixel is, or null if it is off it. */
  const at = (x: number, y: number) => {
    const dx = x - bx;
    const dy = y - by;
    const t = (dx * ca + dy * sa) / length;
    const bend = Math.sin(Math.max(0, Math.min(1, t)) * Math.PI) * 1.6 * (ca < 0 ? 1 : -1);
    const u = -dx * sa + dy * ca - bend;
    const half = halfAt(t);
    return Math.abs(u) <= half ? { t, u, half } : null;
  };

  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const spot = at(x, y);
      if (!spot) continue;
      const { t, u, half } = spot;
      const edge = !at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1);
      const lit = ca < 0 ? u > 0 : u < 0;
      const side = Math.abs(u);
      const vein =
        Math.abs(((t * length + side * 0.9) % 6) - 3) < 0.5 && side > 1.4 && side < half - 1.6;
      let tone = lit ? 3 : 2;
      if (vein) tone--;
      if (!lit && side > half * 0.62) tone = 1;
      if (side < 0.62 && t < 0.93) tone = 4;
      if (back) tone = Math.max(1, tone - 1);
      dot(c, green[edge ? 0 : tone], x, y);
    }
}

function stem(c: Context, x0: number, y0: number, x1: number, y1: number, w: number) {
  const green = RAMP.leaf;
  const steps = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)));
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = y0 + ((y1 - y0) * i) / steps;
    dot(c, green[0], x - 1, y, w + 2, 1);
    dot(c, green[2], x, y, w, 1);
    dot(c, green[3], x, y, 1, 1);
  }
}

/** A glazed pot with one painted band that follows its curve. */
function pot(c: Context) {
  const { cream, teal } = RAMP;
  const tone = (q: number, ramp: Ramp) =>
    ramp[q < 0.1 ? 2 : q < 0.4 ? 4 : q < 0.66 ? 3 : q < 0.86 ? 2 : 1];
  for (let y = 78; y < 95; y++) {
    const w = 15.5 - (y - 78) * 0.24;
    for (let x = Math.ceil(-w); x < w; x++) {
      if (y >= 94 && Math.abs(x) > w - 2) continue;
      const q = (x + w) / (2 * w);
      const sag = Math.round(1.6 * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)));
      const band = y - 83 - sag;
      const stripe = (band === 1 || band === 2) && (x + 60) % 6 < 2;
      dot(c, tone(q, band >= 0 && band < 4 && !stripe ? teal : cream), X0 + x, y);
    }
  }
  // The rim, and the soil inside it.
  for (let x = -18; x < 18; x++) {
    const q = (x + 18) / 36;
    for (let y = 0; y < 5; y++)
      dot(c, y === 4 ? cream[Math.abs(x) > 15 ? 0 : 1] : tone(q, cream), X0 + x, Y0 + y);
  }
  dot(c, cream[4], X0 - 17, Y0, 24, 1);
  dot(c, "#4a2a1b", X0 - 15, Y0, 30, 1);
  dot(c, "#6b4129", X0 - 9, Y0, 16, 1);
}

export const plantArt = () =>
  cutout(WIDTH, HEIGHT, (c) => {
    leaf(c, [39, 42, -58, 31, 8], true);
    leaf(c, [38, 42, -124, 31, 8], true);
    stem(c, X0, Y0, X0, 38, 2);
    stem(c, X0, 60, 28, 54, 1);
    stem(c, X0, 58, 51, 51, 1);
    leaf(c, [39, 38, -91, 36, 8.5]);
    leaf(c, [29, 55, -160, 28, 7.5]);
    leaf(c, [50, 52, -22, 27, 7.5]);
    leaf(c, [38, 66, -140, 25, 7]);
    leaf(c, [41, 66, -42, 25, 7]);
    pot(c);
    stem(c, X0, 72, X0, Y0, 2);
  });
