import { HEIGHT, setPixel, WIDTH, type Frame } from "./raster";
import type { Effect } from "./pose";

function dot(f: Frame, x: number, y: number, r: number, colour: string) {
  for (let j = -r; j <= r; j++)
    for (let i = -r; i <= r; i++)
      if (i * i + j * j <= r * r + 0.4) setPixel(f, x + i, y + j, colour);
}

/** The whoosh left behind by a swatting paw. */
function arc(f: Frame, cx: number, cy: number, r: number, a0: number, a1: number, w: number) {
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const q = (Math.atan2(y - cy, x - cx) - a0) / (a1 - a0);
      if (q < 0 || q > 1) continue;
      const d = r - Math.hypot(x - cx, y - cy);
      const thickness = w * Math.sin(q * Math.PI) + 0.6;
      if (d >= 0 && d < thickness) setPixel(f, x, y, d > thickness * 0.6 ? "#ffe2b8" : "#ffffff");
      else if (d < 0 && d > -1) setPixel(f, x, y, "#7d6f96");
    }
}

function claw(f: Frame, x: number, y: number, count: number, length: number, progress: number) {
  for (let i = 0; i < count; i++)
    for (let t = 0; t <= length; t++) {
      const q = t / length;
      if (q > progress * 1.6 || q < progress * 1.6 - 1) continue;
      const X = Math.round(x + i * 7 - t * 0.35);
      const wide = t > 3 && t < length - 5;
      setPixel(f, X - 1, y + t, "#5b4a63");
      setPixel(f, X, y + t, "#ffffff");
      setPixel(f, X + 1, y + t, wide ? "#ffffff" : "#5b4a63");
      if (wide) setPixel(f, X + 2, y + t, "#ffe2b8");
    }
}

function snore(f: Frame, x: number, y: number, size: number) {
  x = Math.round(x);
  y = Math.round(y);
  for (let i = 0; i < size; i++) {
    setPixel(f, x + i, y, "#7c86c9");
    setPixel(f, x + i, y + size - 1, "#7c86c9");
    setPixel(f, x + size - 1 - i, y + i, "#7c86c9");
  }
}

function star(f: Frame, x: number, y: number, r: number, colour: string) {
  for (let i = -r; i <= r; i++) {
    setPixel(f, x + i, y, colour);
    setPixel(f, x, y + i, colour);
  }
  setPixel(f, x, y, "#ffffff");
}

function bang(f: Frame, x: number, y: number) {
  for (const j of [0, 1, 2, 3, 4, 5, 7, 8]) {
    setPixel(f, x, y + j, "#e2483d");
    setPixel(f, x + 1, y + j, "#e2483d");
  }
}

const VEIN: [number, number][] = [
  [0, 1],
  [1, 1],
  [1, 0],
  [4, 0],
  [4, 1],
  [5, 1],
  [0, 4],
  [1, 4],
  [1, 5],
  [4, 5],
  [4, 4],
  [5, 4],
];

function vein(f: Frame, x: number, y: number) {
  for (const [a, b] of VEIN) setPixel(f, x + a, y + b, "#e2483d");
}

export function drawEffect(f: Frame, effect: Effect) {
  switch (effect[0]) {
    case "dot":
      return dot(f, effect[1], effect[2], effect[3], effect[4]);
    case "arc":
      return arc(f, effect[1], effect[2], effect[3], effect[4], effect[5], effect[6]);
    case "claw":
      return claw(f, effect[1], effect[2], effect[3], effect[4], effect[5]);
    case "z":
      return snore(f, effect[1], effect[2], effect[3]);
    case "star":
      return star(f, effect[1], effect[2], effect[3], effect[4]);
    case "bang":
      return bang(f, effect[1], effect[2]);
    case "vein":
      return vein(f, effect[1], effect[2]);
  }
}
