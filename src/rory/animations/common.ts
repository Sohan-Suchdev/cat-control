import type { Point } from "../math";
import { TAU } from "../math";
import { pose, type Pose } from "../pose";

export interface Animation {
  /** Length of one play-through. */
  secs: number;
  /** Plays once instead of looping. */
  once?: boolean;
  /** Ground covered per loop in frame pixels, so feet never slide. */
  stride?: number;
  /** Pose at phase `t`, 0 to 1. */
  at: (t: number) => Pose;
}

export const S = Math.sin;

export const sitting = (changes: Partial<Pose>): Pose =>
  pose({
    hip: [37, 53.5],
    chest: [47, 47],
    head: [49, 34],
    sit: 1,
    fn: [51, 61],
    ff: [47.5, 61],
    hn: [43, 61],
    hf: [46, 61],
    arch: -1,
    tail: [
      [-8, 4],
      [-15, 4],
      [-19, -2],
    ],
    ...changes,
  });

/** The slow swish of a sitting cat's tail. */
export const sway = (t: number, amount = 1): Point[] => [
  [-8, 4],
  [-15, 4 - S(t * TAU) * amount],
  [-19 + S(t * TAU) * 1.5 * amount, -2 - S(t * TAU + 0.8) * 2.5 * amount],
];
