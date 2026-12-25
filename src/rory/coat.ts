/* What a coat is, and the tortoiseshell one. Patches are defined in body-part coordinates,
   so they never flicker as she moves. */
import { oval } from "./math";

/** Five colour slots: blk and brn cover the body, org and gin are markings, crm is muzzle,
    chest and paws. pnk is ears and nose leather. */
export type Material = "blk" | "brn" | "org" | "crm" | "gin" | "pnk";

/** [shadow, base, light, outline] */
export type Shades = readonly [string, string, string, string];

/** `s` runs along a part (tail end or chest is 1), `v` across it (back -1, belly 1). */
export type Pattern = (s: number, v: number) => Material;

export interface Coat {
  /** Left and right. */
  ears: readonly [Material, Material];
  body: Pattern;
  neck: Pattern;
  /** Unlike the other patterns this takes head coordinates in pixels. */
  head: (x: number, y: number) => Material;
  tail: Pattern;
  frontNear: Pattern;
  frontFar: Pattern;
  hindNear: Pattern;
  hindFar: Pattern;
}

const noise = (i: number, j: number) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const body: Pattern = (s, v) => {
  const a = Math.floor(s * 13);
  const b = Math.floor(v * 3.5);
  const n = noise(a, b);
  s += (n - 0.5) * 0.09;
  v += (n - 0.5) * 0.2;
  if (oval(s, v, 0.95, 0.75, 0.2, 0.6)) return "crm";
  if (oval(s, v, 0.36, -0.6, 0.07, 0.4) || oval(s, v, 0.7, 0.1, 0.05, 0.28)) return "gin";
  if (
    oval(s, v, 0.34, -0.5, 0.09, 0.5) ||
    oval(s, v, 0.72, 0.15, 0.07, 0.38) ||
    oval(s, v, 0.08, 0.1, 0.06, 0.35)
  )
    return "org";
  if (
    oval(s, v, 0.3, -0.4, 0.19, 0.8) ||
    oval(s, v, 0.7, -0.2, 0.15, 0.85) ||
    oval(s, v, 0.5, 0.95, 0.3, 0.4)
  )
    return "brn";
  return noise(a + 31, b + 7) < 0.07 ? "brn" : "blk";
};

const neck: Pattern = (_s, v) => (v > 0.25 ? "crm" : v < -0.45 ? "blk" : "brn");

const head = (x: number, y: number): Material => {
  if (oval(x, y, 1, 6.1, 4.9, 3)) return "crm";
  if (oval(x, y, 1.4, -4.4, 1.1, 2.4) || oval(x, y, 8.6, 5, 1.7, 1.5)) return "gin";
  if (oval(x, y, 1.2, -5.2, 1.5, 3.8)) return "org";
  if (oval(x, y, 7.6, 4.6, 2.6, 2.2)) return "org";
  if (x > 2.6 + Math.sin(y * 1.2) * 0.8) return "brn";
  if (oval(x, y, -7.6, 4.8, 2.6, 2.4)) return "brn";
  return "blk";
};

const tail: Pattern = (s, v) =>
  s > 0.4 && s < 0.5 && v < 0.1
    ? "gin"
    : s > 0.94
      ? "org"
      : (s > 0.3 && s < 0.52 && v < 0.3) || (s > 0.66 && s < 0.8 && v > -0.2)
        ? "brn"
        : "blk";

const frontNear: Pattern = (s) => (s > 0.84 ? "crm" : s > 0.52 && s < 0.64 ? "gin" : "brn");
const frontFar: Pattern = (s) => (s > 0.84 ? "org" : "blk");
const hindNear: Pattern = (s, v) => (s > 0.88 ? "crm" : s < 0.3 && v < 0 ? "brn" : "blk");
const hindFar: Pattern = (s) => (s > 0.88 ? "crm" : "brn");

export const patches: Coat = {
  ears: ["blk", "brn"],
  body,
  neck,
  head,
  tail,
  frontNear,
  frontFar,
  hindNear,
  hindFar,
};
