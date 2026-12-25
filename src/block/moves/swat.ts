/* Letter swat: she walks the page a line at a time, slapping letters off as she goes. */
import { ANIMS } from "../../rory";
import { SLAP_HITS } from "../../rory/animations/move";
import { clamp } from "../../rory/math";
import { arrival, MISSED_ONE } from "../../shared/dialogue";
import { between } from "../fx";
import type { Page } from "../page";
import { go, type Script, tween, wait, type World } from "../script";
import { createLitter, type Loose } from "./litter";
import { intoRoom } from "./room";

export function* swat(world: World, page: Page): Script {
  const { view, cat, fx } = world;
  const { width, height, big } = view;
  const litter = createLitter(world, page);
  world.layer = litter.draw;
  // One letter in the middle is left behind for later.
  const last = litter.items.filter(
    (l) =>
      l.letter &&
      /[a-z]/.test(l.letter.ch) &&
      l.x > width * 0.3 &&
      l.x < width * 0.7 &&
      l.y > height * 0.25 &&
      l.y < height * 0.62,
  )[3];

  const size = big - 1 || 1;
  const rows = Math.max(2, Math.round(height / (50 * size)));
  const rowHeight = (height + 6) / rows;
  const rowOf = new Map(
    litter.items.map((l) => [l, clamp(Math.floor(l.y / rowHeight), 0, rows - 1)]),
  );
  const reach = (ANIMS.slapwalk.stride! * size) / 2;

  /** Clears what is in front of the paw that just landed. */
  function slap(row: number, way: number, everything = false) {
    const x = cat.x + way * 22 * size;
    const y = cat.y - 24 * size;
    let hit = 0;
    for (const item of litter.items) {
      if (item.off || item === last || rowOf.get(item) !== row) continue;
      if (!everything && (item.x - x) * way >= reach * 0.62) continue;
      litter.lift(item);
      hit++;
      fling(item, way, x, y);
    }
    fx.swish(x + way * 17 * size, y + 7 * size, way, size * 0.8);
    if (hit) {
      fx.shake = Math.max(fx.shake, 2.5);
      fx.dust(x + way * 4 * size, y, 3);
    }
  }

  function fling(item: Loose, way: number, x: number, y: number) {
    const near = 1 - Math.min(1, Math.abs(item.x - x) / (reach * 2));
    const letter = Boolean(item.letter);
    item.vx = way * (letter ? between(900, 480) * (0.6 + near * 0.6) : between(1250, 950));
    item.vy = letter ? -between(460, 140) + (item.y - y) * 0.6 : -between(420, 260);
    item.spin = way * (letter ? between(15, 5) : between(3, 1.2));
  }

  cat.size = size;
  cat.visible = true;
  cat.snap(1);
  cat.x = -34 * size;
  cat.say(arrival(world.visits), 1.4);
  let way: 1 | -1 = 1;
  for (let row = 0; row < rows; row++) {
    const y = (row + 1) * rowHeight - 6;
    const end = way > 0 ? width - 30 * size : 30 * size;
    if (!row) cat.y = y;
    else {
      // A small hop down to the next line, turning as she goes.
      const from = { x: cat.x, y: cat.y };
      cat.set("air", 0.35);
      cat.turn(way);
      yield* tween(0.32, (q) => {
        cat.y = from.y + (y - from.y) * q * q - Math.sin(q * Math.PI) * 8 * size * (1 - q);
        cat.x = from.x + way * q * q * 10 * size;
        cat.seek(0.35 + q * 0.5);
      });
      fx.dust(cat.x, cat.y, 4);
    }
    cat.set("slapwalk", 0.12);
    const top = clamp(width / 2.1, 300, 900);
    let speed = top * 0.6;
    let before = cat.phase;
    while ((end - cat.x) * way > 0) {
      const dt = yield;
      speed = Math.min(top, speed + top * 3 * dt);
      cat.x += way * speed * dt;
      const now = cat.phase;
      for (const hit of SLAP_HITS)
        if (Math.floor(now - hit) > Math.floor(before - hit)) slap(row, way);
      before = now;
    }
    cat.set("swat");
    yield* wait(0.17);
    slap(row, way, true);
    yield* wait(0.16);
    way = way > 0 ? -1 : 1;
  }
  cat.set("idle");
  yield* wait(0.7);

  if (last) {
    const side = Math.sign(last.x - cat.x) || -1;
    cat.turn(side);
    yield* go(cat, last.x - side * 6 * big, "walk", 420);
    cat.set("look");
    cat.say(MISSED_ONE, 1.3);
    yield* wait(1);
    litter.lift(last);
    Object.assign(last, { vx: 0, vy: 20, spin: 5 });
    while (last.y < cat.y - 34 * big && !last.resting) yield;
    Object.assign(last, { vx: -cat.face * 160, vy: -260 });
    cat.set("grumpy");
    yield* wait(0.75);
  }

  cat.set("scratch");
  yield* wait(0.25);
  fx.shake = 8;
  litter.drop();
  while (!litter.gone) yield;
  fx.shake = 6;
  fx.dust(width * 0.25, height, 14);
  fx.dust(width * 0.75, height, 14);
  world.layer = null;
  cat.set("idle");
  yield* wait(0.45);
  yield* intoRoom(world);
}
