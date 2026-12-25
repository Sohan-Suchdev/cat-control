/* Rory: a tortoiseshell cat drawn by a small pixel rig. No DOM or chrome APIs in here. */
import { actAnimations } from "./animations/act";
import type { Animation } from "./animations/common";
import { moveAnimations } from "./animations/move";
import { restAnimations } from "./animations/rest";
import { clamp } from "./math";
import { pose, type Pose } from "./pose";

export { blend, type Pose } from "./pose";
export { GROUND, HEIGHT, rgb, WIDTH, type Frame } from "./raster";
export { draw } from "./rig";

export type AnimName =
  keyof typeof restAnimations | keyof typeof moveAnimations | keyof typeof actAnimations;

export const ANIMS: Record<AnimName, Animation> = {
  ...restAnimations,
  ...moveAnimations,
  ...actAnimations,
};

/** Looping animations wrap the phase; one-shot ones hold their last pose. */
export function poseAt(name: AnimName, phase: number): Pose {
  const animation = ANIMS[name];
  return animation.at(animation.once ? clamp(phase, 0, 1) : ((phase % 1) + 1) % 1);
}

/** Halfway through a turn: bunched up on the centre line, so mirroring her does not jump. */
export const PIVOT: Pose = pose({
  hip: [42.5, 51],
  chest: [44, 51],
  head: [43.5, 38],
  fn: [47, 61],
  ff: [44, 61],
  hn: [41, 61],
  hf: [44, 61],
  tail: [
    [-3, -6],
    [-1, -13],
    [2, -19],
  ],
});
