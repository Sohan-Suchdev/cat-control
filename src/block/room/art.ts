/* The things on the wall and the pot plant, each painted as its own cut-out. */
import { draw, poseAt, WIDTH } from "../../rory";
import { blob, type Context, cutout, disc, dot, type Ramp, RAMP, slab, speckle } from "./pixels";

const DAY_SKY = ["#5fb1d6", "#7cc4e0", "#9ed7e8", "#c6e9ec"];
const NIGHT_SKY = ["#141a3f", "#1c2452", "#283468", "#39497f"];
const SUN: Ramp = ["#f7c64a", "#fbd766", "#ffe488", "#fff0ae", "#fffbe0"];
const MOON: Ramp = ["#c9b98a", "#e0d3a2", "#f3e9bd", "#fdf7d8", "#fffdf0"];

function sky(c: Context, x: number, y: number, w: number, h: number, day: boolean) {
  const bands = day ? DAY_SKY : NIGHT_SKY;
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const t = (j / h) * 3.4 + ((i + j) & 1) * 0.35;
      dot(c, bands[Math.min(3, t | 0)], x + i, y + j);
    }
  if (day) {
    blob(c, x + w - 16, y + 15, 8, 8, SUN, 0.6);
    for (const [a, b] of [
      [8, 17],
      [30, 30],
    ]) {
      dot(c, "#fff", x + a, y + b, 18, 4);
      dot(c, "#fff", x + a + 4, y + b - 3, 9, 3);
      dot(c, "#d6eef2", x + a + 1, y + b + 4, 16, 1);
    }
    return;
  }
  const rnd = speckle(11);
  disc(c, "#36447c", x + w - 18, y + 18, 14, 14);
  disc(c, "#4a5890", x + w - 18, y + 18, 11, 11);
  blob(c, x + w - 18, y + 18, 8, 8, MOON, 0.7);
  dot(c, "#d9cb99", x + w - 21, y + 16, 2, 2);
  dot(c, "#d9cb99", x + w - 16, y + 20, 3, 1);
  for (let k = 0; k < 20; k++)
    dot(c, k % 4 ? "#aab4dd" : "#fff", x + 2 + rnd() * (w - 5), y + 2 + rnd() * h * 0.6);
}

function skyline(c: Context, x: number, y: number, w: number, h: number, day: boolean) {
  const far = day ? "#8ab8a0" : "#202a57";
  const near = day ? "#4f8658" : "#10142f";
  const glass = day ? "#dff3f5" : "#ffd977";
  for (let i = 0; i < w; i++) dot(c, far, x + i, y + h - 16 - Math.sin(i * 0.12) * 3, 1, 20);
  for (const [a, b, d] of [
    [2, 15, 13],
    [17, 11, 10],
    [29, 18, 12],
    [w - 16, 13, 14],
  ]) {
    dot(c, near, x + a, y + h - b, d, b);
    for (let k = 0; k < d / 2; k++) dot(c, near, x + a + k, y + h - b - k, d - k * 2, 1);
    dot(c, glass, x + a + 3, y + h - b + 4, 2, 3);
    if (d > 11) dot(c, glass, x + a + 8, y + h - b + 4, 2, 3);
  }
  dot(c, near, x, y + h - 3, w, 3);
}

/** Curtains with folds, tied back, on a gold rail. */
function curtains(c: Context, w: number, h: number) {
  const { linen, teal, gold } = RAMP;
  for (const right of [false, true]) {
    for (let j = 0; j < h + 13; j++) {
      const t = j / (h + 13);
      const width = t < 0.62 ? 17 - t * 13 : 9 + (t - 0.62) * 15;
      for (let i = 0; i < width; i++) {
        const fold = Math.sin(i * 1.15 + t * 1.5) * 1.3 + 2.2 - (i > width - 2 ? 1 : 0);
        const tone = linen[Math.max(0, Math.min(4, Math.round(fold)))];
        dot(c, tone, right ? w + 42 - i : 1 + i, 3 + j);
      }
    }
    dot(c, teal[3], right ? w + 32 : 2, 3 + (h + 13) * 0.6, 10, 3);
    dot(c, teal[1], right ? w + 32 : 2, 5 + (h + 13) * 0.6, 10, 1);
  }
  dot(c, gold[2], 0, 1, w + 44, 3);
  dot(c, gold[4], 0, 1, w + 44, 1);
  disc(c, gold[3], 2, 3, 3, 3);
  disc(c, gold[3], w + 42, 3, 3, 3);
}

export const windowArt = (w: number, h: number, day: boolean) =>
  cutout(w + 44, h + 26, (c) => {
    const x = 22;
    const y = 12;
    const { wood } = RAMP;
    slab(c, x - 6, y - 5, w + 12, h + 11, wood);
    dot(c, wood[0], x - 1, y - 1, w + 2, h + 2);
    sky(c, x, y, w, h, day);
    skyline(c, x, y, w, h, day);
    dot(c, wood[1], x + w / 2 - 1, y, 4, h);
    dot(c, wood[3], x + w / 2 - 1, y, 1, h);
    dot(c, wood[1], x, y + h / 2 - 1, w, 4);
    dot(c, wood[3], x, y + h / 2 - 1, w, 1);
    // Two glints on the glass.
    c.globalAlpha = 0.16;
    for (let k = 0; k < 12; k++) {
      dot(c, "#fff", x + 5 + k, y + 20 - k, 5, 1);
      dot(c, "#fff", x + w / 2 + 8 + k, y + h / 2 + 22 - k, 4, 1);
    }
    c.globalAlpha = 1;
    slab(c, x - 10, y + h + 5, w + 20, 6, wood);
    curtains(c, w, h);
  });

/** A framed picture of herself. */
export const portraitArt = () =>
  cutout(48, 46, (c) => {
    const { gold, teal } = RAMP;
    slab(c, 0, 0, 48, 46, gold);
    dot(c, gold[1], 3, 3, 42, 40);
    dot(c, gold[4], 4, 42, 40, 1);
    for (let j = 0; j < 37; j++)
      for (let i = 0; i < 39; i++) {
        const near = Math.hypot(i - 19, j - 14) + ((i + j) & 1) * 3 < 17;
        dot(c, teal[near ? 3 : 2], 5 + i, 4 + j);
      }
    draw(poseAt("idle", 0.1)).pixels.forEach((colour, i) => {
      const x = (i % WIDTH) - 30;
      const y = Math.floor(i / WIDTH) - 14;
      if (colour && x >= 0 && x < 38 && y >= 0 && y < 37) dot(c, colour, 5 + x, 4 + y);
    });
    for (const [x, y] of [
      [0, 0],
      [43, 0],
      [0, 41],
      [43, 41],
    ])
      blob(c, x + 2, y + 2, 3, 3, gold, 0.5);
  });

function leaf(c: Context, x: number, y: number, rx: number, ry: number, angle: number) {
  const { leaf: green } = RAMP;
  c.save();
  c.translate(x, y);
  for (let t = -1; t <= 1; t += 0.045) {
    const half = Math.sqrt(1 - t * t) * ry;
    for (let u = -half; u <= half; u++) {
      const tone = Math.abs(u) < 0.7 ? 4 : u < 0 ? 3 : u < half * 0.5 ? 2 : 1;
      dot(
        c,
        green[tone],
        Math.cos(angle) * t * rx - Math.sin(angle) * u,
        Math.sin(angle) * t * rx + Math.cos(angle) * u,
      );
    }
  }
  c.restore();
}

export const plantArt = () =>
  cutout(70, 92, (c) => {
    const { leaf: green, cream, teal } = RAMP;
    c.translate(6, 0);
    for (const [x, y] of [
      [12, 34],
      [24, 14],
      [44, 24],
      [50, 46],
      [8, 54],
      [31, 40],
    ])
      for (let t = 0; t < 1; t += 0.02)
        dot(c, green[1], 29 + (x - 29) * t, 72 + (y - 72) * t - Math.sin(t * 3) * 4, 2, 1);
    for (const [x, y, rx, ry, angle] of [
      [10, 53, 11, 6, 0.45],
      [49, 45, 11, 6, -0.5],
      [13, 31, 13, 7, 0.75],
      [45, 22, 13, 7, -0.85],
      [26, 14, 14, 7, 1.4],
      [32, 42, 12, 7, -1.1],
      [20, 48, 10, 5, 0.95],
    ])
      leaf(c, x, y, rx, ry, angle);
    for (let j = 0; j < 21; j++) {
      const w = 15 - j * 0.2;
      for (let i = -w; i < w; i++) {
        const t = (i + w) / (2 * w);
        dot(c, cream[t < 0.1 ? 2 : t < 0.4 ? 4 : t < 0.65 ? 3 : t < 0.85 ? 2 : 1], 29 + i, 71 + j);
      }
    }
    dot(c, cream[3], 12, 68, 34, 5);
    dot(c, cream[4], 12, 68, 34, 1);
    dot(c, cream[1], 12, 72, 34, 1);
    dot(c, "#4a2a1b", 15, 67, 28, 1);
    for (let i = 16; i < 42; i += 6) {
      dot(c, teal[2], i, 79, 3, 3);
      dot(c, teal[2], i + 3, 82, 3, 3);
    }
  });
