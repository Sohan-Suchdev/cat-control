/* Where she performs: her position on screen and the steps a scene is written in. */
import { createActor, type Motion } from "../pet/actor";
import { createBubble } from "../pet/bubble";
import { createSprite } from "../pet/sprite";
import { ANIMS, type AnimName, draw, type Frame, GROUND, HEIGHT, poseAt, WIDTH } from "../rory";
import { snapScale } from "../shared/position";
import type { World } from "./chase";

/** Thrown into a scene that has been called off, so it unwinds. */
export class Cancelled extends Error {}

type Step = (dt: number) => Motion | "done";

export interface Point {
  x: number;
  y: number;
}

/** Poses she holds for a long time; a dozen frames a second is plenty. */
const RESTING: AnimName[] = ["idle", "look", "grumpy", "beg", "sleep"];

export function createStage(layer: HTMLElement) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const sprite = createSprite();
  const bubble = createBubble();
  const actor = createActor("idle", 1);
  const scale = snapScale(innerHeight < 640 ? 2 : 3, devicePixelRatio);
  sprite.resize(scale);
  sprite.canvas.style.position = "fixed";
  layer.append(sprite.canvas, bubble.element);

  const world = (): World => ({
    width: innerWidth,
    height: innerHeight,
    floor: innerHeight - 4,
    scale,
  });
  const position: Point = { x: 30 * scale, y: world().floor };
  let frame: Frame = draw(actor.pose());
  let running: { step: Step; done: () => void; fail: (e: Error) => void } | undefined;
  /** Above 1 she is faster: repeat offenders get less patience. */
  let pace = 1;
  /** Set while something else moves her, such as the chase. */
  let driven = false;
  let last = performance.now();
  let drawnAt = 0;
  let floor = world().floor;

  addEventListener("resize", () => {
    const next = world();
    position.x = Math.min(position.x, next.width - 30 * scale);
    position.y = position.y === floor ? next.floor : Math.min(position.y, next.floor);
    floor = next.floor;
  });

  /** Screen position of a point in the current frame. */
  const toScreen = (x: number, y: number): Point => ({
    x: position.x + actor.face * (x - WIDTH / 2) * scale,
    y: position.y + (y - GROUND) * scale,
  });

  function tick(time: number) {
    const dt = Math.min(0.033, Math.max(0, (time - last) / 1000)) * pace;
    last = time;
    const motion = running?.step(dt);
    if (motion === "done") {
      running?.done();
      running = undefined;
    }
    if (!driven) actor.advance(dt, typeof motion === "object" ? motion : {});
    const resting = !driven && !actor.turning && RESTING.includes(actor.anim);
    if (!resting || time - drawnAt > 80) {
      drawnAt = time;
      // With reduced motion she holds each pose instead of animating it.
      frame = draw(still.matches ? poseAt(actor.anim, 0) : actor.pose());
      sprite.draw(frame, actor.face);
    }
    sprite.canvas.style.left = `${position.x - (WIDTH / 2) * scale}px`;
    sprite.canvas.style.top = `${position.y - GROUND * scale}px`;
    bubble.place(position.x, position.y - (GROUND - HEIGHT * 0.25) * scale);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  /** Runs a step function every frame until it says it is done. */
  const during = (step: Step) =>
    new Promise<void>((done, fail) => {
      running?.fail(new Cancelled());
      running = { step, done, fail };
    });

  const wait = (secs: number) => {
    let elapsed = 0;
    return during((dt) => ((elapsed += dt) >= secs ? "done" : {}));
  };

  /** Plays an animation from its start, by default for one play-through. */
  function act(anim: AnimName, secs = ANIMS[anim].secs) {
    actor.play(anim);
    return wait(secs);
  }

  async function jump(target: Point) {
    actor.look(target.x - position.x);
    await act("wiggle", 0.35);
    const from = { ...position };
    const height = 40 + Math.abs(target.y - from.y) * 0.25;
    const secs = 0.4 + Math.hypot(target.x - from.x, target.y - from.y) / 2000;
    let elapsed = 0;
    actor.play("air");
    await during((dt) => {
      elapsed += dt;
      const u = Math.min(1, elapsed / secs);
      position.x = from.x + (target.x - from.x) * u;
      position.y = from.y + (target.y - from.y) * u - height * 4 * u * (1 - u);
      if (u === 1) return "done";
      const vy = (target.y - from.y - height * 4 * (1 - 2 * u)) / secs;
      return { vy, launchSpeed: (height * 4) / secs };
    });
    await act("land");
  }

  /** Gets her there: on foot along the same level, otherwise in one leap. */
  async function go(target: Point, speed = 220 * scale) {
    if (still.matches) {
      Object.assign(position, target);
      return;
    }
    if (Math.abs(target.y - position.y) > 8) return jump(target);
    if (Math.abs(target.x - position.x) < 2) return;
    actor.look(target.x - position.x);
    actor.play(speed > 150 * scale ? "run" : "trot");
    await during((dt) => {
      const left = target.x - position.x;
      const moved = Math.sign(left) * Math.min(Math.abs(left), speed * dt);
      position.x += moved;
      if (Math.abs(target.x - position.x) < 1) return "done";
      return { distance: Math.abs(moved) / scale, vx: Math.sign(left) * speed };
    });
  }

  return {
    actor,
    bubble,
    position,
    scale,
    world,
    during,
    wait,
    act,
    go,
    toScreen,
    get frame() {
      return frame;
    },
    set pace(value: number) {
      pace = value;
    },
    set driven(value: boolean) {
      driven = value;
    },
    face(direction: number) {
      actor.look(direction);
    },
    /** Calls off whatever she is doing. */
    cancel() {
      running?.fail(new Cancelled());
      running = undefined;
      driven = false;
      pace = 1;
      bubble.hide();
      position.y = Math.min(position.y, world().floor);
    },
  };
}

export type Stage = ReturnType<typeof createStage>;
