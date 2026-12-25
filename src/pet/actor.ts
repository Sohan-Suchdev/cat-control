/* One cat mid-performance: which animation she is in, how far through, and which way she faces.
   It smooths the joins so no caller has to. */
import { ANIMS, type AnimName, blend, PIVOT, type Pose, poseAt } from "../rory";
import { clamp, ease } from "../rory/math";

export type Facing = 1 | -1;

export interface Motion {
  /** Ground covered since the last call, in frame pixels. */
  distance?: number;
  /** Screen velocity, for the tail to lag behind. */
  vx?: number;
  vy?: number;
  /** While airborne, take-off speed, so the jump pose tracks the real arc. */
  launchSpeed?: number;
  /** The caller is setting the phase itself. */
  hold?: boolean;
}

const FADES: Partial<Record<AnimName, number>> = {
  sleep: 0.4,
  stretch: 0.25,
  idle: 0.22,
  look: 0.3,
  groom: 0.25,
  guard: 0.3,
  air: 0.07,
  land: 0.05,
  run: 0.1,
  cling: 0.07,
  alert: 0.1,
  grumpy: 0.16,
};

const turnSeconds = (anim: AnimName) => (anim === "air" ? 0.14 : anim === "run" ? 0.16 : 0.24);

export function createActor(initial: AnimName, facing: Facing = 1) {
  let anim = initial;
  let phase = 0;
  let face = facing;
  let from: Pose | undefined;
  let shown: Pose | undefined;
  let fade = 1;
  let fadeSecs = 0.12;
  /* A turn runs 0 to 1 and flips her halfway, while she is bunched up. */
  let turn = 0;
  let turnTo = facing;
  let vx = 0;
  let vy = 0;
  let smoothVx = 0;
  let smoothVy = 0;

  return {
    get anim() {
      return anim;
    },
    get phase() {
      return phase;
    },
    get face() {
      return face;
    },
    get turning() {
      return turn > 0;
    },
    /** The way she is facing, or about to be. */
    get heading(): Facing {
      return turn > 0 ? turnTo : face;
    },

    play(next: AnimName, at = 0) {
      if (next === anim) return;
      from = shown;
      fade = 0;
      fadeSecs = FADES[next] ?? 0.13;
      // Gaits keep their phase so the legs do not jump.
      if (!(ANIMS[next].stride && ANIMS[anim].stride)) phase = at;
      anim = next;
    },

    seek(at: number) {
      phase = at;
    },

    /** Faces a way at once, for a leap that has no time to turn. */
    snap(direction: Facing) {
      face = turnTo = direction;
      turn = 0;
    },

    look(direction: number) {
      const wanted = Math.sign(direction) as Facing | 0;
      if (wanted && wanted !== face && turn === 0) {
        turn = 0.0001;
        turnTo = wanted;
      }
    },

    advance(dt: number, motion: Motion = {}) {
      vx = motion.vx ?? 0;
      vy = motion.vy ?? 0;
      const { stride, secs } = ANIMS[anim];
      if (stride) phase += (motion.distance ?? 0) / stride;
      else if (motion.hold) {
        // Phase stays where it was put.
      } else if (anim === "air" && motion.launchSpeed) {
        const wanted = clamp(0.5 + (vy / motion.launchSpeed) * 0.5, 0, 1);
        phase += (wanted - phase) * Math.min(1, dt * 22);
      } else phase += dt / secs;
      fade = Math.min(1, fade + dt / fadeSecs);
      if (turn > 0) {
        const before = turn;
        turn += dt / turnSeconds(anim);
        if (before < 0.5 && turn >= 0.5) face = turnTo;
        if (turn >= 1) turn = 0;
      }
      smoothVx += (vx - smoothVx) * Math.min(1, dt * 7);
      smoothVy += (vy - smoothVy) * Math.min(1, dt * 7);
    },

    pose(): Pose {
      let p = poseAt(anim, phase);
      if (from && fade < 1) p = blend(from, p, ease(fade));
      shown = p;
      if (turn > 0) {
        const bunched = 1 - Math.abs(2 * turn - 1);
        p = { ...blend(p, PIVOT, ease(bunched)), eyes: p.eyes };
      }
      const lagX = clamp((smoothVx - vx) * face * 0.022, -7, 7);
      const lagY = clamp((smoothVy - vy) * 0.014, -7, 7);
      if (p.wrap < 0.5 && (lagX || lagY))
        p = {
          ...p,
          tail: p.tail.map(([x, y], i) => [x + (lagX * (i + 1)) / 3, y + (lagY * (i + 1)) / 3]),
        };
      return p;
    },
  };
}

export type Actor = ReturnType<typeof createActor>;
