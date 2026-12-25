/* A tiny software rasteriser: body parts are painted onto one frame and outlined. */
import { wearing } from "./cats";
import type { Material } from "./coat";
import type { Point } from "./math";

export const WIDTH = 88;
export const HEIGHT = 68;
/** The ground line she stands on. */
export const GROUND = 62;

/** What a shape says about one pixel it covers. `nx`/`ny` are a surface normal for shading. */
export interface Sample {
  mat: Material;
  nx: number;
  ny: number;
  /** False where the part should melt into what is behind it instead of being outlined. */
  line?: boolean;
}

export interface Shape {
  sample(x: number, y: number): Sample | null;
  /** [left, top, right, bottom] */
  box: readonly [number, number, number, number];
}

export interface Frame {
  /** Row-major hex colours, null where transparent. */
  pixels: (string | null)[];
  materials: (Material | null)[];
  /** Where something held in her mouth sits. */
  anchor?: { x: number; y: number };
  /** The tip of her near front paw. */
  paw?: Point;
}

export const createFrame = (): Frame => ({
  pixels: new Array<string | null>(WIDTH * HEIGHT).fill(null),
  materials: new Array<Material | null>(WIDTH * HEIGHT).fill(null),
});

export function setPixel(f: Frame, x: number, y: number, colour: string, mat?: Material) {
  x = Math.round(x);
  y = Math.round(y);
  if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return;
  const i = y * WIDTH + x;
  f.pixels[i] = colour;
  f.materials[i] = mat ?? null;
}

export function rgb(colour: string): [number, number, number] {
  const channel = (i: number) => parseInt(colour.slice(i, i + 2), 16);
  return [channel(1), channel(3), channel(5)];
}

/** Far-side limbs are drawn darker. */
const darken = (colour: string) =>
  "#" +
  rgb(colour)
    .map((v) =>
      Math.round(v * 0.74)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

export function paint(f: Frame, shape: Shape, dim = false) {
  const [left, top, right, bottom] = shape.box;
  const x0 = Math.max(0, Math.floor(left));
  const y0 = Math.max(0, Math.floor(top));
  const x1 = Math.min(WIDTH - 1, Math.ceil(right));
  const y1 = Math.min(HEIGHT - 1, Math.ceil(bottom));
  if (x1 < x0 || y1 < y0) return;

  // Sample the whole part first (with a blank border) so its edge can be found.
  const w = x1 - x0 + 3;
  const hit = new Array<Sample | null>(w * (y1 - y0 + 3)).fill(null);
  const at = (x: number, y: number) => (y - y0 + 1) * w + x - x0 + 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) hit[at(x, y)] = shape.sample(x, y);

  const { colours } = wearing();
  const put: [number, string, Material][] = [];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const k = at(x, y);
      const s = hit[k];
      if (!s) continue;
      const light = -s.ny * 0.85 + s.nx * 0.3;
      const i = y * WIDTH + x;
      let colour: string = colours[s.mat][light > 0.5 ? 2 : light < -0.42 ? 0 : 1];
      if (dim) colour = darken(colour);
      // Outline only where the edge of this part crosses something already painted.
      const overlaps =
        (!hit[k - 1] && x > 0 && f.pixels[i - 1]) ||
        (!hit[k + 1] && x < WIDTH - 1 && f.pixels[i + 1]) ||
        (!hit[k - w] && y > 0 && f.pixels[i - WIDTH]) ||
        (!hit[k + w] && y < HEIGHT - 1 && f.pixels[i + WIDTH]);
      if (s.line !== false && overlaps) colour = colours[s.mat][3];
      put.push([i, colour, s.mat]);
    }
  for (const [i, colour, mat] of put) {
    f.pixels[i] = colour;
    f.materials[i] = mat;
  }
}

/** Draws the outer outline around everything painted so far. */
export function outline(f: Frame) {
  const add: [number, string][] = [];
  const m = f.materials;
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) {
      const i = y * WIDTH + x;
      if (f.pixels[i]) continue;
      const beside =
        (y < HEIGHT - 1 && m[i + WIDTH]) ||
        (x < WIDTH - 1 && m[i + 1]) ||
        (x > 0 && m[i - 1]) ||
        (y > 0 && m[i - WIDTH]);
      if (beside) add.push([i, wearing().colours[beside][3]]);
    }
  for (const [i, colour] of add) f.pixels[i] = colour;
}
