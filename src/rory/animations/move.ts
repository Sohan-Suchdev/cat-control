/* Getting around: gaits, pouncing, jumping and landing. */
import { ease, TAU, type Point } from "../math";
import { blend, flow, pose, type Pose } from "../pose";
import { S, type Animation } from "./common";

/** A paw over one gait cycle: planted and sliding back at body speed, then lifted forward. */
const step = (q: number, half: number, down: number, lift: number): Point => {
  q = ((q % 1) + 1) % 1;
  if (q < down) return [half - (2 * half * q) / down, 0];
  const u = (q - down) / (1 - down);
  return [-half + 2 * half * (u - (S(u * TAU) / TAU) * 0.6), -S(u * Math.PI) * lift];
};

/** Paw positions in the order front near, front far, hind near, hind far. */
const gait = (
  t: number,
  half: number,
  down: number,
  lift: number,
  offsets: number[],
  base: number[],
): Point[] =>
  offsets.map((offset, i) => {
    const [x, y] = step(t + offset, half, down, lift);
    return [base[i] + x, 61 + y];
  });

const walk: Animation = {
  secs: 0.8,
  stride: 24,
  at: (t) => {
    const [fn, ff, hn, hf] = gait(t, 7, 0.6, 4, [0, 0.5, 0.25, 0.75], [51.5, 51.5, 35, 35]);
    const bob = S(t * TAU * 2) * 0.6;
    return pose({
      hip: [35, 50 + bob],
      chest: [50, 49.5 - bob],
      head: [58 + S(t * TAU * 2 + 1) * 0.4, 37 - bob * 0.6],
      fn,
      ff,
      hn,
      hf,
      tail: [
        [-6, -6],
        [-8 + S(t * TAU) * 0.8, -13],
        [-5 + S(t * TAU - 0.8) * 2.5, -20],
      ],
    });
  },
};

const trot: Animation = {
  secs: 0.5,
  stride: 34,
  at: (t) => {
    const [fn, ff, hn, hf] = gait(t, 8, 0.47, 5, [0, 0.5, 0.5, 0], [52, 52, 35, 35]);
    const bob = Math.abs(S(t * TAU)) * 2 - 1;
    return pose({
      hip: [35, 49.5 - bob],
      chest: [50, 48.8 - bob],
      head: [58, 36 - bob * 0.5],
      fn,
      ff,
      hn,
      hf,
      tail: [
        [-5, -7],
        [-6, -15],
        [-2 + S(t * TAU) * 2, -22],
      ],
    });
  },
};

const stalk: Animation = {
  secs: 1.1,
  stride: 18,
  at: (t) => {
    const [fn, ff, hn, hf] = gait(t, 6, 0.68, 3, [0, 0.5, 0.28, 0.78], [54, 54, 35, 35]);
    const bob = S(t * TAU * 2);
    return pose({
      hip: [34, 54 + bob * 0.5],
      chest: [50, 54.5 - bob * 0.5],
      arch: 1,
      head: [59, 48.5],
      eyes: "slit",
      ears: 0.25,
      fn,
      ff,
      hn,
      hf,
      tail: [
        [-9, 3],
        [-16, 4],
        [-21, 2 + S(t * TAU) * 2.5],
      ],
    });
  },
};

const wiggle: Animation = {
  secs: 0.8,
  at: (t) => {
    const w = S(t * TAU * 2);
    const v = S(t * TAU * 2 - 0.9);
    return pose({
      hip: [34.5 + w * 1.5, 51 - Math.abs(w) * 0.8],
      chest: [49.5 + w * 0.3, 55],
      head: [57.5, 48.5 + Math.abs(w) * 0.3],
      eyes: "big",
      ears: 0.1,
      fn: [57, 61],
      ff: [53, 61],
      hn: [35, 61],
      hf: [39, 61],
      tail: [
        [-6, -5],
        [-9 + v * 3, -11],
        [-9 + v * 6, -17],
      ],
    });
  },
};

const run: Animation = {
  secs: 0.42,
  stride: 82,
  at: (t) => {
    const key = (
      hip: Point,
      chest: Point,
      arch: number,
      head: Point,
      hn: Point,
      hf: Point,
      fn: Point,
      ff: Point,
      lift: number,
    ): Pose =>
      pose({
        hip,
        chest,
        arch,
        head,
        hn,
        hf,
        fn,
        ff,
        reach: 1.15,
        ears: 0.3,
        tail: [
          [-8, -2 + lift * 0.3],
          [-15, -3 + lift * 0.7],
          [-22, -2 + lift],
        ],
      });
    // prettier-ignore
    return flow(t, [
      [0, key([37, 49], [49, 51], -3, [57, 40], [46, 61], [49, 60], [50, 56], [53, 54], 3)],
      [0.14, key([36, 48], [50, 48], -1, [59, 37], [37, 61], [41, 61], [58, 52], [61, 50], 1)],
      [0.3, key([34, 46], [51, 46], 1, [60, 35], [25, 60], [28, 61], [66, 51], [69, 48], -3)],
      [0.46, key([33, 45], [51, 47], 1.5, [60, 36], [20, 54], [22, 57], [66, 57], [66, 53], -5)],
      [0.6, key([34, 45], [51, 49], 0, [59, 38], [22, 50], [23, 53], [58, 61], [63, 61], -4)],
      [0.76, key([36, 46], [50, 50], -3, [58, 40], [31, 52], [32, 54], [45, 61], [50, 61], 0)],
      [0.89, key([37, 47], [49, 51], -4.5, [57, 41], [41, 55], [44, 56], [42, 57], [45, 59], 3)],
    ], true);
  },
};

/** 0 take-off, 0.5 top of the arc, 1 just before landing. */
const air: Animation = {
  secs: 0.9,
  once: true,
  at: (t) =>
    flow(t, [
      [
        0,
        pose({
          hip: [35, 50],
          chest: [48, 42],
          head: [55, 30],
          rot: -0.16,
          eyes: "big",
          reach: 1.2,
          fn: [61, 42],
          ff: [59, 38],
          hn: [28, 61],
          hf: [32, 61],
          arm: 1,
          tail: [
            [-6, 5],
            [-11, 9],
            [-18, 10],
          ],
        }),
      ],
      [
        0.25,
        pose({
          hip: [33, 48],
          chest: [50, 41],
          arch: 0.5,
          head: [57, 30],
          rot: -0.12,
          eyes: "big",
          reach: 1.25,
          fn: [68, 41],
          ff: [68, 36],
          hn: [20, 58],
          hf: [23, 60],
          arm: 1,
          tail: [
            [-8, 3],
            [-15, 5],
            [-22, 4],
          ],
        }),
      ],
      [
        0.5,
        pose({
          hip: [34, 45],
          chest: [50, 43],
          arch: -1.5,
          head: [58, 32],
          rot: 0,
          eyes: "big",
          mouth: "open",
          reach: 1.25,
          fn: [69, 43],
          ff: [70, 38],
          hn: [24, 53],
          hf: [28, 55],
          arm: 1,
          tail: [
            [-8, -1],
            [-15, -2],
            [-22, -3],
          ],
        }),
      ],
      [
        0.75,
        pose({
          hip: [35, 43],
          chest: [50, 46],
          arch: -2,
          head: [59, 36],
          rot: 0.1,
          eyes: "big",
          reach: 1.15,
          fn: [64, 55],
          ff: [62, 51],
          hn: [27, 51],
          hf: [31, 53],
          arm: 1,
          tail: [
            [-7, -6],
            [-12, -12],
            [-15, -18],
          ],
        }),
      ],
      [
        1,
        pose({
          hip: [35, 43],
          chest: [50, 48],
          arch: -1,
          head: [58, 38],
          rot: 0.12,
          eyes: "big",
          reach: 1.15,
          fn: [58, 61],
          ff: [55, 60],
          hn: [30, 54],
          hf: [34, 56],
          tail: [
            [-6, -7],
            [-9, -15],
            [-8, -22],
          ],
        }),
      ],
    ]),
};

const coiled = pose({
  hip: [35, 54],
  chest: [49, 56],
  head: [56, 49.5],
  eyes: "big",
  ears: 0.2,
  fn: [56, 61],
  ff: [52, 61],
  hn: [35, 61],
  hf: [39, 61],
  tail: [
    [-8, 2],
    [-15, 3],
    [-20, 1],
  ],
});

const leap: Animation = {
  secs: 1.1,
  once: true,
  at: (t) => {
    if (t < 0.28) return blend(wiggle.at(0), coiled, ease(t / 0.28));
    if (t < 0.36) return blend(coiled, air.at(0), (t - 0.28) / 0.08);
    return air.at(((t - 0.36) / 0.64) * 0.7);
  },
};

const fall: Animation = { secs: 0.9, once: true, at: (t) => air.at(0.5 + t * 0.5) };

const land: Animation = {
  secs: 0.42,
  once: true,
  at: (t) => {
    const squash = pose({
      hip: [35, 54],
      chest: [49.5, 56],
      head: [57, 49],
      fat: 1.05,
      fn: [57, 61],
      ff: [53, 61],
      hn: [34, 61],
      hf: [38, 61],
      ears: 0.5,
      eyes: "shut",
      tail: [
        [-7, -3],
        [-12, -8],
        [-12, -15],
      ],
    });
    const p = flow(t, [
      [0, air.at(1)],
      [0.3, squash],
      [1, pose({})],
    ]);
    if (t > 0.15 && t < 0.8)
      p.fx = [
        ["dot", 24 - t * 12, 60 - t * 4, 2, "#b9aa98"],
        ["dot", 67 + t * 10, 60 - t * 4, 2, "#b9aa98"],
        ["dot", 19 - t * 12, 61, 1, "#9a8c7d"],
      ];
    return p;
  },
};

const skid: Animation = {
  secs: 0.5,
  at: (t) => {
    const w = S(t * TAU);
    const loop = (offset: number) => (t + offset) % 1;
    return pose({
      hip: [33, 53 + w * 0.4],
      chest: [47, 49],
      head: [53, 37],
      rot: -0.14,
      eyes: "big",
      mouth: "open",
      ears: 0.6,
      reach: 1.1,
      fn: [60, 61],
      ff: [56, 61],
      hn: [41, 61],
      hf: [45, 61],
      tail: [
        [-6, -7],
        [-6 + w, -14],
        [0 + w * 2, -20],
      ],
      fx: [
        ["dot", 66 + loop(0) * 7, 59 - loop(0) * 6, 2, "#b9aa98"],
        ["dot", 69 + loop(0.5) * 7, 61 - loop(0.5) * 5, 1, "#9a8c7d"],
        ["dot", 63 + loop(0.3) * 6, 61, 1, "#b9aa98"],
      ],
    });
  },
};

const cling: Animation = {
  secs: 0.8,
  at: (t) => {
    const w = S(t * TAU);
    return pose({
      hip: [62, 49 + w * 0.5],
      chest: [62, 35 + w * 0.5],
      head: [58, 22 + w * 0.4],
      rot: -0.1,
      eyes: "big",
      ears: 0.2,
      reach: 1.1,
      fn: [75, 28],
      ff: [75, 34],
      hn: [75, 55],
      hf: [75, 60],
      tail: [
        [-7, 5],
        [-9 + w, 11],
        [-7 + w * 2.5, 13.5],
      ],
    });
  },
};

/* A walk where every step of a front paw is a slap: wind up high, swing through, plant it,
   then the other paw. */
const SLAP_GROUND = 0.46;
/** When in the cycle each front paw lands its blow. */
export const SLAP_HITS = [0.31, 0.81];
/* [time through the swing, x in strides, height] */
const SWING: [number, number, number][] = [
  [0.4, -1, 35],
  [0.58, 9, 33],
  [0.74, 17, 43],
];

function slapStep(t: number, home: number, reach: number, slaps: boolean): Point {
  const u = ((t % 1) + 1) % 1;
  if (u < SLAP_GROUND) return [home + reach - (2 * reach * u) / SLAP_GROUND, 61];
  const v = (u - SLAP_GROUND) / (1 - SLAP_GROUND);
  if (!slaps) return [home - reach + 2 * reach * ease(v), 61 - 5 * S(v * Math.PI)];
  const keys: [number, number, number][] = [[0, -reach, 61], ...SWING, [1, reach, 61]];
  let i = 0;
  while (v > keys[i + 1][0]) i++;
  const [from, to] = [keys[i], keys[i + 1]];
  const k = ease((v - from[0]) / (to[0] - from[0]));
  return [home + from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
}

const slapwalk: Animation = {
  secs: 0.6,
  stride: (2 * 13) / SLAP_GROUND,
  at: (t) => {
    const p = trot.at(t);
    const fn = slapStep(t, 51, 13, true);
    const ff = slapStep(t + 0.5, 51, 13, true);
    const up = Math.max(61 - fn[1], 61 - ff[1]) / 28;
    return {
      ...p,
      fn,
      ff,
      hn: slapStep(t + 0.25, 35, 13, false),
      hf: slapStep(t + 0.75, 35, 13, false),
      reach: 1.3,
      chest: [p.chest[0], p.chest[1] - up * 3],
      head: [p.head[0] + up, p.head[1] - up * 2],
      eyes: "angry",
    };
  },
};

export const moveAnimations = {
  slapwalk,
  walk,
  trot,
  stalk,
  wiggle,
  run,
  air,
  leap,
  fall,
  land,
  skid,
  cling,
};
