/* A pose is everything that changes between frames. This file defines it and mixes poses. */
import { clamp, type Point } from "./math";

export type Eyes = "open" | "slit" | "big" | "half" | "shut" | "happy" | "angry";
export type Mouth = "shut" | "open" | "lick" | "frown";

/** Small drawings laid over a frame. */
export type Effect =
  | ["dot", x: number, y: number, r: number, colour: string]
  | ["arc", cx: number, cy: number, r: number, from: number, to: number, width: number]
  | ["claw", x: number, y: number, count: number, length: number, progress: number]
  | ["z", x: number, y: number, size: number]
  | ["star", x: number, y: number, r: number, colour: string]
  | ["bang", x: number, y: number]
  | ["vein", x: number, y: number];

export interface Pose {
  hip: Point;
  chest: Point;
  /** How far the middle of the back is pushed down. */
  arch: number;
  head: Point;
  /** Head tilt in radians. */
  rot: number;
  eyes: Eyes;
  mouth: Mouth;
  /** 0 pricked, 1 flat. */
  ears: number;
  fat: number;
  /** Limb length multiplier. */
  reach: number;
  /** Tail points, relative to the hip. */
  tail: Point[];
  /** Paws: front/hind, near/far side. */
  fn: Point;
  ff: Point;
  hn: Point;
  hf: Point;
  /* Switches, numbers so they can be blended: each counts as on above 0.5. */
  legs: number;
  sit: number;
  /** Near front paw drawn in front of the head. */
  arm: number;
  /** Far front paw drawn in front too. */
  both: number;
  /** Tail wrapped round the front of her. */
  wrap: number;
  fx: Effect[];
}

const BASE: Readonly<Pose> = {
  hip: [35, 50],
  chest: [50, 49.5],
  arch: 0,
  head: [58, 37],
  rot: 0,
  eyes: "open",
  mouth: "shut",
  ears: 0,
  fat: 1,
  reach: 1,
  tail: [
    [-7, -4],
    [-11, -11],
    [-9, -19],
  ],
  fn: [53, 61],
  ff: [49, 61],
  hn: [34, 61],
  hf: [38, 61],
  legs: 1,
  sit: 0,
  arm: 0,
  both: 0,
  wrap: 0,
  fx: [],
};

export const pose = (changes: Partial<Pose>): Pose => ({ ...BASE, fx: [], ...changes });

const isPoint = (v: Point | Point[]): v is Point => typeof v[0] === "number";

/** Weighted mix of poses. Words such as eyes cannot be averaged, so they come from `near`. */
function weighted(poses: Pose[], weights: number[], near: Pose): Pose {
  const total = (value: (p: Pose) => number) =>
    poses.reduce((sum, p, i) => sum + value(p) * weights[i], 0);
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(BASE) as (keyof Pose)[]) {
    const v = poses[0][key];
    if (typeof v === "number") out[key] = total((p) => p[key] as number);
    else if (key === "fx" || typeof v === "string") out[key] = near[key];
    else if (isPoint(v as Point | Point[]))
      out[key] = [0, 1].map((d) => total((p) => (p[key] as Point)[d]));
    else
      out[key] = (v as Point[]).map((_, j) =>
        [0, 1].map((d) => total((p) => (p[key] as Point[])[j][d])),
      );
  }
  return out as unknown as Pose;
}

export const blend = (a: Pose, b: Pose, t: number): Pose =>
  weighted([a, b], [1 - t, t], t < 0.5 ? a : b);

export type Key = [time: number, pose: Pose];

/** Passes through every key pose without stopping at any of them (a Hermite spline). */
export function flow(t: number, keys: Key[], loop = false): Pose {
  const n = keys.length;
  const time = (i: number) =>
    loop ? keys[((i % n) + n) % n][0] + Math.floor(i / n) : keys[clamp(i, 0, n - 1)][0];
  const key = (i: number) => (loop ? keys[((i % n) + n) % n][1] : keys[clamp(i, 0, n - 1)][1]);

  let i = 0;
  if (loop && t < keys[0][0]) i = -1;
  while (i < n - (loop ? 1 : 2) && t >= time(i + 1)) i++;

  const t1 = time(i);
  const t2 = time(i + 1);
  const d = t2 - t1;
  const u = clamp((t - t1) / d, 0, 1);
  const h1 = u ** 3 - 2 * u * u + u;
  const h2 = u ** 3 - u * u;
  const h = 3 * u * u - 2 * u ** 3;
  const a = (h1 * d) / Math.max(0.001, t2 - time(i - 1));
  const b = (h2 * d) / Math.max(0.001, time(i + 2) - t1);
  return weighted(
    [key(i - 1), key(i), key(i + 1), key(i + 2)],
    [-a, 1 - h - b, h + a, b],
    u < 0.5 ? key(i) : key(i + 1),
  );
}
