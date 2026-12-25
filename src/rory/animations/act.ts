/* Performances: what she does to get your attention or make a point. */
import { TAU, type Point } from "../math";
import { flow, pose, type Eyes, type Pose } from "../pose";
import { S, sitting, type Animation } from "./common";
import { moveAnimations } from "./move";

const swat: Animation = {
  secs: 0.55,
  at: (t) => {
    const key = (fn: Point, chest: Point, head: Point, rot: number, eyes: Eyes, ears: number) =>
      sitting({ arm: 1, reach: 1.15, fn, chest, head, rot, eyes, ears });
    const p = flow(
      t,
      [
        [0, key([57, 48], [47, 47], [48.5, 34.5], 0, "slit", 0.1)],
        [0.34, key([60, 29], [46, 46.5], [46, 34], -0.14, "slit", 0.25)],
        [0.5, key([67, 42], [49, 47.5], [51, 35.5], 0.12, "angry", 0.5)],
        [0.62, key([63, 57], [49, 48], [51, 36.5], 0.14, "angry", 0.5)],
      ],
      true,
    );
    if (t > 0.38 && t < 0.66) {
      const early = t < 0.5;
      p.fx = [
        [
          "arc",
          48,
          46,
          early ? 25 : 27,
          early ? -0.95 : -0.55,
          early ? 0.15 : 0.55,
          early ? 4 : 2.5,
        ],
      ];
    }
    return p;
  },
};

const scratch: Animation = {
  secs: 0.7,
  at: (t) => {
    // Height of a paw: a quick drag down, then a slower reach back up.
    const paw = (k: number) => {
      const q = k % 1;
      const eased = q < 0.45 ? (q / 0.45) * 0.5 : 0.5 + ((q - 0.45) / 0.55) * 0.5;
      return 38 - Math.cos(eased * TAU) * -13;
    };
    const a = (t * 2) % 1;
    const bob = S(t * TAU * 2);
    const p = pose({
      hip: [37 + bob * 0.4, 50],
      chest: [45 + bob * 0.6, 37 + bob * 0.7],
      head: [48 + bob, 24 + bob * 0.8],
      rot: bob * 0.06,
      eyes: "angry",
      ears: 0.4,
      mouth: "open",
      reach: 1.25,
      arm: 1,
      both: 1,
      hn: [35, 61],
      hf: [43, 61],
      fn: [63, paw(t)],
      ff: [62, paw(t + 0.5)],
      tail: [
        [-7, 5],
        [-13, 6 + bob * 1.5],
        [-19, 2 + bob * 4],
      ],
    });
    if (a > 0.1 && a < 0.75) p.fx = [["claw", t < 0.5 ? 68 : 70, 20, 3, 24, (a - 0.1) / 0.5]];
    return p;
  },
};

const carry: Animation = {
  secs: 0.5,
  stride: 34,
  at: (t) => {
    const p = moveAnimations.trot.at(t);
    return { ...p, head: [p.head[0], p.head[1] - 1], rot: -0.08, eyes: "happy" };
  },
};

const guard: Animation = {
  secs: 2.6,
  at: (t) => {
    const breath = S(t * TAU) * 0.5;
    return pose({
      legs: 0,
      wrap: 1,
      fat: 1.08,
      hip: [37, 53.5],
      chest: [47, 53.5],
      arch: -1 - breath * 0.5,
      head: [53, 41 + breath],
      eyes: t > 0.8 && t < 0.87 ? "shut" : "half",
      tail: [
        [-8, 4],
        [-1, 8],
        [9 + S(t * TAU) * 2, 7.5],
      ],
    });
  },
};

const push: Animation = {
  secs: 1.1,
  at: (t) => {
    const h = Math.max(0, S(t * TAU));
    const b = S(t * TAU);
    return pose({
      hip: [35 + h * 2, 50 + h * 0.5],
      chest: [48 + h * 3, 47],
      head: [54 + h * 3, 35.5],
      rot: 0.1,
      eyes: b > 0.2 ? "shut" : "half",
      ears: 0.4,
      reach: 1.15,
      arm: 1,
      both: 1,
      fn: [66 + h * 2.5, 46],
      ff: [65 + h * 2.5, 51],
      hn: [26, 61],
      hf: [33, 61],
      tail: [
        [-7, -4],
        [-12, -7 + b * 2],
        [-17, -12 + b * 2],
      ],
    });
  },
};

const grumpy: Animation = {
  secs: 1.1,
  at: (t) => {
    const w = S(t * TAU);
    const v = S(t * TAU - 0.9);
    return sitting({
      eyes: "angry",
      mouth: "frown",
      ears: 0.8,
      head: [49, 35],
      tail: [
        [-8, 3],
        [-15, 2 + w * 2.5],
        [-20 + Math.abs(v) * 1.5, -1 - v * 6],
      ],
      fx: t < 0.6 ? [["vein", 62, 20]] : [],
    });
  },
};

const upright: Partial<Pose> = {
  eyes: "big",
  tail: [
    [-6, -4],
    [-8, -12],
    [-6, -19],
  ],
};

const alert: Animation = {
  secs: 0.8,
  once: true,
  at: (t) => {
    const p = flow(t, [
      [0, sitting({ eyes: "half" })],
      [0.22, sitting({ chest: [47, 50], head: [49, 39], eyes: "big", ears: 0.4 })],
      [0.5, sitting({ ...upright, hip: [37, 52.5], chest: [47, 43.5], head: [50, 28.5] })],
      [0.75, sitting({ ...upright, chest: [47, 46.5], head: [49.5, 33] })],
      [1, sitting(upright)],
    ]);
    if (t > 0.3) p.fx = [["bang", 66, 13]];
    return p;
  },
};

const beg: Animation = {
  secs: 1.5,
  at: (t) => {
    const w = S(t * TAU * 2);
    return pose({
      sit: 1,
      hip: [39, 53],
      chest: [44.5, 43],
      head: [48, 29.5 + Math.abs(w) * 0.5],
      rot: 0.1 * S(t * TAU),
      eyes: "big",
      mouth: t > 0.5 && t < 0.85 ? "open" : "frown",
      ears: 0.25,
      arm: 1,
      both: 1,
      fn: [55, 48 + w * 2],
      ff: [52, 49 + w * 2],
      hn: [45, 61],
      hf: [48, 61],
      tail: [
        [-9, 5],
        [-15, 5],
        [-20, 2 + w * 1.5],
      ],
    });
  },
};

const celebrate: Animation = {
  secs: 1,
  at: (t) => {
    const h = Math.abs(S(t * TAU));
    const y = -h * 9;
    const w = t < 0.5 ? 1 : -1;
    return pose({
      hip: [38, 51 + y],
      chest: [45, 41 + y],
      head: [48, 28 + y],
      rot: w * h * 0.13,
      eyes: "happy",
      mouth: "open",
      reach: 1.2,
      arm: 1,
      fn: [61, 37 + y - h * 5],
      ff: [32, 35 + y - h * 5],
      hn: [35 - h * 1.5, 61 + y * 0.8],
      hf: [43 + h * 1.5, 61 + y * 0.8],
      tail: [
        [-7, 2],
        [-12, -5],
        [-10 + w * h * 3, -13],
      ],
      fx: [
        ["star", 17 + t * 4, 24 - h * 4, 2, "#ffcf4a"],
        ["star", 75 - t * 3, 16 + h * 5, 3, "#ffcf4a"],
        ["star", 72, 42 - h * 5, 1, "#f58fa0"],
      ],
    });
  },
};

export const actAnimations = { swat, scratch, carry, guard, push, grumpy, alert, beg, celebrate };
