/* The hunt: stalk, wiggle, run, leap, kick off a wall, catch, carry off, guard, give back.
   Pure simulation over a box of screen pixels; the page only draws it. */
import type { Actor, Motion } from "../pet/actor";
import type { AnimName } from "../rory";

export interface World {
  width: number;
  height: number;
  floor: number;
  /** Screen pixels per art pixel. */
  scale: number;
}

interface Point {
  x: number;
  y: number;
}

export interface Senses {
  cursor: Point & { vx: number; present: boolean };
  /** Where her mouth and near front paw were drawn last, on screen. */
  mouth: Point;
  paw?: Point;
}

export type ChaseEvent = "caught" | "huff" | "released";

type Phase =
  | "alert"
  | "wait"
  | "stalk"
  | "wiggle"
  | "run"
  | "skid"
  | "air"
  | "cling"
  | "land"
  | "huff"
  | "carry"
  | "guard";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function createChase(actor: Actor, start: Point, world: () => World) {
  const position = { ...start };
  let phase: Phase = "alert";
  let since = 0;
  let v = 0;
  let vy = 0;
  let launchSpeed = 1;
  let grounded = true;
  let misses = 0;
  let kicks = 0;
  let skids = 0;
  let holding = false;
  actor.play("alert");

  const to = (next: Phase, anim?: AnimName, at = 0) => {
    phase = next;
    since = 0;
    if (anim) actor.play(anim, at);
  };
  /** Accelerates towards a wanted speed. */
  const push = (wanted: number, acceleration: number, dt: number) => {
    v += clamp(wanted - v, -acceleration * dt, acceleration * dt);
  };

  function step(dt: number, { cursor, mouth, paw }: Senses): ChaseEvent | undefined {
    const { width, height, floor, scale } = world();
    /* The motion was tuned at scale 2. */
    const unit = scale / 2;
    const half = 23 * scale;
    const startX = position.x;
    const active = !holding && cursor.present;
    let moving = false;
    let event: ChaseEvent | undefined;
    since += dt;

    const towards = (x: number) =>
      Math.abs(x - position.x) < 14 * unit ? actor.heading : Math.sign(x - position.x);

    /** Jump at where the cursor is going to be. */
    const launch = () => {
      const gravity = 2100 * unit;
      const below = cursor.y > position.y - 30 * scale;
      const rise = below
        ? 38 * unit
        : Math.max(38 * unit, Math.min(height, position.y - 23 * scale - cursor.y + 14 * unit));
      const up = Math.sqrt(2 * gravity * rise);
      const airtime = (up / gravity) * (below ? 1.7 : 1);
      const direction = towards(cursor.x);
      actor.look(direction);
      const lead = clamp(cursor.vx * 0.12, -90 * unit, 90 * unit);
      const aim = cursor.x + lead - position.x - direction * 24 * scale;
      vy = -up;
      launchSpeed = up;
      v = clamp(aim / airtime, -950 * unit, 950 * unit);
      skids = 0;
      grounded = false;
      to("air", "air");
    };

    if (grounded && !holding && !cursor.present && phase !== "alert" && phase !== "wait")
      to("wait", "idle");

    switch (phase) {
      case "alert":
        if (active) actor.look(towards(cursor.x));
        if (since > 0.6) to(active ? "stalk" : "wait", active ? "stalk" : "idle");
        break;
      case "wait":
        if (active && since > 0.15) to("stalk", "stalk");
        break;
      case "stalk": {
        actor.look(towards(cursor.x));
        moving = true;
        const creep = Math.abs(cursor.x - position.x) > 70 * unit && !actor.turning;
        push(creep ? actor.face * 70 * unit : 0, 420 * unit, dt);
        if (since > 0.8) to("wiggle", "wiggle");
        break;
      }
      case "wiggle":
        actor.look(towards(cursor.x));
        // She gets quicker to pounce with every miss.
        if (since > 0.5 * Math.max(0.4, 1 - misses * 0.16) && !actor.turning) {
          kicks = 0;
          launch();
        }
        break;
      case "run": {
        const distance = cursor.x - position.x;
        const speed = (430 + misses * 45) * unit;
        moving = true;
        if (
          Math.abs(distance) > 60 * unit &&
          Math.sign(distance) !== actor.face &&
          !actor.turning
        ) {
          if (Math.abs(v) > 200 * unit) {
            skids++;
            to("skid", "skid");
            break;
          }
          actor.look(Math.sign(distance));
        }
        push(actor.heading * speed, (actor.turning ? 2400 : 1900) * unit, dt);
        actor.play(Math.abs(v) < 150 * unit ? "trot" : "run");
        const close = Math.abs(distance) < (90 + misses * 10) * unit;
        if (close || since > 1.8 || (skids > 1 && since > 0.25 && !actor.turning))
          to("wiggle", "wiggle");
        break;
      }
      case "skid":
        moving = true;
        v *= Math.exp(-dt * 7);
        if (since > 0.22) {
          actor.look(-actor.face);
          to("run", "trot");
        }
        break;
      case "air": {
        vy += 2100 * unit * dt;
        position.y += vy * dt;
        position.x += v * dt;
        moving = true;
        if (position.x < half || position.x > width - half) {
          position.x = clamp(position.x, half, width - half);
          const above = cursor.y < position.y - 30 * unit && position.y < floor - 30 * unit;
          if (kicks < 3 && active && above) {
            kicks++;
            v = vy = 0;
            position.x = position.x < width / 2 ? 34 * scale : width - 34 * scale;
            actor.look(position.x < width / 2 ? -1 : 1);
            to("cling", "cling");
            break;
          }
          v = 0;
        }
        const ceiling = 54 * scale;
        if (position.y < ceiling) {
          position.y = ceiling;
          vy = Math.max(0, vy);
        }
        if (vy > 0 && position.y >= floor) {
          position.y = floor;
          v *= 0.45;
          vy = 0;
          grounded = true;
          if (!holding) misses++;
          to("land", "land");
        }
        break;
      }
      case "cling":
        position.y = Math.min(floor, position.y + 24 * unit * dt);
        if (since > 0.24) launch();
        break;
      case "land":
        if (since < 0.18) break;
        if (holding) to("carry", "carry");
        else if (!active) to("wait", "idle");
        else if (misses % 4 === 3) {
          event = "huff";
          to("huff", "grumpy");
        } else to("run", "trot");
        break;
      case "huff":
        if (active) actor.look(towards(cursor.x));
        if (since > 0.7) to("run", "trot");
        break;
      case "carry": {
        const distance = width - 80 * unit - position.x;
        const home = Math.abs(distance) < 3;
        moving = true;
        if (!home) actor.look(Math.sign(distance));
        const speed = Math.min(185 * unit, 30 * unit + Math.abs(distance) * 3);
        push(home ? 0 : Math.sign(distance) * speed, 500 * unit, dt);
        if (home) {
          v = 0;
          actor.look(-1);
          to("guard", "guard");
        }
        break;
      }
      case "guard":
        if (since > 3.2) event = "released";
        break;
    }

    if (grounded) {
      if (!moving) v *= Math.exp(-dt * 11);
      position.x += v * dt;
    }
    position.x = clamp(position.x, half, width - half);

    if (active && (phase === "air" || phase === "run")) {
      const reaching = phase === "air" && paw ? paw : mouth;
      const distance = Math.hypot(cursor.x - reaching.x, cursor.y - reaching.y);
      if (distance < 11 * scale + misses * 4 * unit) {
        holding = true;
        misses = 0;
        event = "caught";
        if (grounded) to("carry", "carry");
      }
    }

    const motion: Motion = {
      distance: Math.abs(position.x - startX) / scale,
      vx: v,
      vy: grounded ? 0 : vy,
      launchSpeed,
    };
    actor.advance(dt, motion);
    return event;
  }

  return {
    position,
    step,
    get holding() {
      return holding;
    },
    get guarding() {
      return phase === "guard";
    },
  };
}
