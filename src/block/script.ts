/* The steps her scenes are written in. A script is a generator: each `yield` waits one frame and
   comes back with the seconds that passed, so nothing runs while the tab is hidden. */
import { clamp } from "../rory/math";
import type { Cat } from "./cat";
import type { Fx } from "./fx";
import type { Page } from "./page";
import type { View } from "./view";

export type Script = Generator<void, void, number>;

export interface World {
  view: View;
  cat: Cat;
  fx: Fx;
  context: CanvasRenderingContext2D;
  /** Where the real pointer is. */
  mouse: { x: number; y: number };
  /** Drawn over the room: the page being destroyed. */
  layer: ((dt: number) => void) | null;
  /** Drawn over the cat. */
  above: (() => void) | null;
  /** How dark the room is, 0 to 1. */
  dark: number;
  visits: number;
  /** Something she remembers about this visit, in place of her usual line. */
  remark?: string;
  /** Shows the hanging sign. */
  sign(): void;
}

/** A moving scene set on the pictured page. */
export type Move = (world: World, page: Page) => Script;

export function* wait(secs: number): Script {
  let t = 0;
  while ((t += yield) < secs);
}

export function* tween(secs: number, each: (k: number) => void): Script {
  let t = 0;
  while (t < secs) {
    t = Math.min(secs, t + (yield));
    each(t / secs);
  }
}

export const ground = (view: View) => view.height - 10;

/** Runs, walks or trots along to `x`, easing in and out. */
export function* go(
  cat: Cat,
  x: number,
  anim: "run" | "walk" | "carry" = "run",
  top = 900,
): Script {
  const way = Math.sign(x - cat.x);
  if (!way) return;
  if (way !== cat.face) {
    cat.turn(way);
    yield* wait(0.09);
  }
  cat.set(anim);
  let speed = top * 0.4;
  while (Math.sign(x - cat.x) === way) {
    const dt = yield;
    speed = Math.min(top, speed + top * 3 * dt);
    cat.x += way * Math.min(speed, Math.max(top * 0.3, Math.abs(x - cat.x) * 9)) * dt;
    if (Math.abs(x - cat.x) < 4) break;
  }
  cat.x = x;
}

/** A jump along a parabola `arc` pixels high. */
export function* leap(
  cat: Cat,
  x: number,
  y: number,
  secs: number,
  arc: number,
  trail = false,
): Script {
  const fromX = cat.x;
  const fromY = cat.y;
  if (x !== fromX) cat.snap(x > fromX ? 1 : -1);
  cat.set("air");
  cat.seek(0);
  yield* tween(secs, (k) => {
    cat.x = fromX + (x - fromX) * k;
    cat.y = fromY + (y - fromY) * k - 4 * arc * k * (1 - k);
    cat.seek(k);
    if (trail) cat.ghosts.push({ x: cat.x, y: cat.y, left: 0.1 });
  });
}

/** Grabs hold of the side of the window: 1 is the right, -1 the left. */
export function* cling({ cat, fx, view }: World, side: 1 | -1): Script {
  cat.x = side < 0 ? 34 * cat.size : view.width - 34 * cat.size;
  cat.snap(side);
  cat.set("cling");
  fx.dust(side < 0 ? 0 : view.width, cat.y - 30 * cat.size, 5);
  yield* wait(0.15);
}

/** Her size eases from what it was to the size she sits at, on the way to the pillow. */
export const grow = (from: number, to: number, k: number) => from + (to - from) * clamp(k, 0, 1);
