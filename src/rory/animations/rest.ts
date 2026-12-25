/* What she does when nobody needs her. */
import { clamp, ease, mix, TAU } from "../math";
import { flow, pose, type Pose } from "../pose";
import { S, sitting, sway, type Animation } from "./common";

const idle: Animation = {
  secs: 4,
  at: (t) => {
    const breath = S(t * TAU * 2) * 0.55;
    const blinking = (t > 0.43 && t < 0.47) || (t > 0.5 && t < 0.53);
    return sitting({
      chest: [47, 47 + breath * 0.5],
      head: [49, 34 + breath],
      fat: 1 + breath * 0.015,
      tail: sway(t),
      eyes: blinking ? "shut" : "open",
      ears: t > 0.72 && t < 0.8 ? 0.28 * S(((t - 0.72) / 0.08) * Math.PI) : 0,
    });
  },
};

const look: Animation = {
  secs: 3,
  at: (t) => {
    const k = S(t * TAU);
    const a = Math.sign(k) * Math.pow(Math.abs(k), 0.45);
    return sitting({
      head: [49 + a * 1.6, 34 + Math.abs(a) * 0.8],
      rot: a * 0.24,
      tail: sway(t),
      eyes: Math.abs(a) > 0.6 ? "big" : "open",
    });
  },
};

const groom: Animation = {
  secs: 2.2,
  at: (t) => {
    const wiping = ease(clamp((t - 0.5) / 0.1, 0, 1)) * (1 - ease(clamp((t - 0.92) / 0.08, 0, 1)));
    const lick = S(t * TAU * 4);
    return sitting({
      arm: 1,
      chest: [47, 47.5],
      head: [49.5, 37 + lick * 0.5],
      rot: mix(0.14, 0.22, wiping),
      fn: [mix(55, 58 + lick * 1.4, wiping), mix(48 + lick * 0.8, 42 + lick * 3, wiping)],
      eyes: "shut",
      mouth: wiping < 0.5 && lick > 0 ? "lick" : "shut",
      tail: sway(t, 0.7),
    });
  },
};

const sleep: Animation = {
  secs: 3.4,
  at: (t) => {
    const breath = S(t * TAU) * 0.5;
    return pose({
      legs: 0,
      wrap: 1,
      fat: 1.1 + breath * 0.04,
      hip: [37, 53.5],
      chest: [47, 54],
      arch: -1 - breath,
      head: [54, 51.5 + breath * 0.5],
      rot: 0.1,
      eyes: "shut",
      ears: 0.15,
      tail: [
        [-8, 4],
        [1, 7.5],
        [14, 7],
      ],
      fx: [
        ["z", 68 + S(t * TAU) * 1.5, 34 - t * 14, 4],
        ["z", 73 - S(t * TAU) * 1.5, 30 - ((t + 0.5) % 1) * 14, 5],
      ],
    });
  },
};

const bow = (changes: Partial<Pose>) =>
  pose({
    hip: [34, 46],
    chest: [50, 55.5],
    arch: 1.5,
    head: [58, 47],
    rot: -0.1,
    reach: 1.2,
    fn: [66, 61],
    ff: [63, 61],
    eyes: "shut",
    mouth: "open",
    ears: 0.4,
    tail: [
      [-6, -8],
      [-6, -16],
      [-1, -22],
    ],
    ...changes,
  });

const stretch: Animation = {
  secs: 2,
  once: true,
  at: (t) =>
    flow(t, [
      [0, pose({})],
      [0.3, bow({})],
      [
        0.65,
        bow({
          hip: [33, 45],
          chest: [51, 56],
          head: [59, 48.5],
          rot: -0.16,
          fn: [68, 61],
          ff: [65, 61],
          ears: 0.6,
        }),
      ],
      [1, pose({})],
    ]),
};

export const restAnimations = { idle, look, groom, sleep, stretch };
