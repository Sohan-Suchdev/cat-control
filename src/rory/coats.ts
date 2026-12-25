/* The other markings a cat can have. */
import type { Coat, Material, Pattern } from "./coat";
import { oval } from "./math";

/** A leg or tail that changes colour past `at`. */
const sock =
  (at: number, to: Material = "crm", from: Material = "blk"): Pattern =>
  (s) =>
    s > at ? to : from;

const muzzle = (x: number, y: number) => oval(x, y, 1, 6.2, 5, 3.2);

/** The M on a tabby's forehead. */
const forehead = (x: number, y: number) =>
  y < -3.4 && [-3.4, 0.6, 4.6].some((k) => Math.abs(x - k - (y + 9) * (k - 0.6) * 0.05) < 0.8);

const cheek = (x: number, y: number) =>
  Math.abs(x) > 8 && (Math.abs(y - 1) < 0.7 || Math.abs(y - 4.2) < 0.7);

export const tabby: Coat = {
  ears: ["blk", "blk"],
  body: (s, v) => {
    if (oval(s, v, 0.95, 0.8, 0.2, 0.6) || v > 0.72) return "crm";
    const saddle = v < 0.5 - Math.abs(s - 0.5) * 0.5;
    return saddle && (s * 6.2 + Math.abs(v) * 0.35) % 1 < 0.36 ? "brn" : "blk";
  },
  neck: (_s, v) => (v > 0.25 ? "crm" : "blk"),
  head: (x, y) => (muzzle(x, y) ? "crm" : forehead(x, y) || cheek(x, y) ? "brn" : "blk"),
  tail: (s) => (s > 0.9 || (s * 5.5) % 1 < 0.38 ? "brn" : "blk"),
  frontNear: (s) => (s > 0.86 ? "crm" : (s * 4) % 1 < 0.3 ? "brn" : "blk"),
  frontFar: sock(0.86),
  hindNear: (s) => (s > 0.88 ? "crm" : (s * 4.5) % 1 < 0.3 ? "brn" : "blk"),
  hindFar: sock(0.88),
};

const black: Pattern = () => "blk";

export const plain: Coat = {
  ears: ["blk", "blk"],
  body: black,
  neck: black,
  head: (x, y) => (oval(x, y, 1, 6.2, 4, 2.4) ? "crm" : "blk"),
  tail: black,
  frontNear: black,
  frontFar: black,
  hindNear: black,
  hindFar: black,
};

export const tuxedo: Coat = {
  ears: ["blk", "blk"],
  body: (s, v) => (oval(s, v, 1, 0.55, 0.24, 0.95) || (v > 0.78 && s > 0.3) ? "crm" : "blk"),
  neck: (_s, v) => (v > -0.1 ? "crm" : "blk"),
  head: (x, y) =>
    muzzle(x, y) || (y > -5 && y < 5 && Math.abs(x - 0.7) < 0.5 + (y + 5) * 0.13) ? "crm" : "blk",
  tail: sock(0.88),
  frontNear: sock(0.72),
  frontFar: sock(0.72),
  hindNear: sock(0.86),
  hindFar: sock(0.86),
};

export const calico: Coat = {
  ears: ["brn", "gin"],
  body: (s, v) => {
    if (v > 0.55) return "blk";
    if (oval(s, v, 0.2, -0.4, 0.17, 0.8)) return "gin";
    if (oval(s, v, 0.52, -0.65, 0.15, 0.7)) return "brn";
    return oval(s, v, 0.8, -0.5, 0.09, 0.5) ? "gin" : "blk";
  },
  neck: () => "crm",
  head: (x, y) => {
    if (muzzle(x, y) || Math.abs(x - 0.6) < 1.3 + Math.max(0, y) * 0.3) return "crm";
    if (oval(x, y, -7.4, -4.4, 6, 6.6)) return "brn";
    return oval(x, y, 8.4, -4, 6.2, 6.4) ? "gin" : "crm";
  },
  tail: (s) => (s < 0.3 ? "gin" : s < 0.62 ? "blk" : "brn"),
  frontNear: () => "crm",
  frontFar: (s) => (s < 0.5 ? "gin" : "crm"),
  hindNear: (s) => (s < 0.4 ? "gin" : "crm"),
  hindFar: () => "crm",
};

export const points: Coat = {
  ears: ["brn", "brn"],
  body: black,
  neck: () => "crm",
  head: (x, y) => (oval(x, y, 0.8, 3.4, 7.2, 5.6) ? "brn" : "blk"),
  tail: (s) => (s > 0.14 ? "brn" : "blk"),
  frontNear: sock(0.5, "brn"),
  frontFar: sock(0.45, "brn"),
  hindNear: sock(0.62, "brn"),
  hindFar: sock(0.58, "brn"),
};
