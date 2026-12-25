/* Page push: the whole page is shoved to the right, teeters, and goes over the edge. */
import { arrival, PUSHED, PUSHING } from "../../shared/dialogue";
import type { Page } from "../page";
import { ground, type Script, tween, wait, type World } from "../script";
import { intoRoom } from "./room";

export function* push(world: World, page: Page): Script {
  const { view, cat, fx, context: c } = world;
  const { width, height, big } = view;
  /* How far the page has been pushed, how it is tipping and falling, and how squashed it is. */
  let x = 0;
  let tilt = 0;
  let fallX = 0;
  let fallY = 0;
  let squash = 0;

  world.layer = () => {
    c.save();
    if (tilt) {
      c.translate(width + fallX, height + fallY);
      c.rotate(tilt);
      c.translate(-width, -height);
    }
    c.translate(x, 0);
    // The edge of the sheet, with a shadow.
    for (const [fill, from, size] of [
      ["#0008", -26, 26],
      ["#b9ad97", -12, 12],
      ["#fff8e6", -12, 5],
    ] as const) {
      c.fillStyle = fill;
      c.fillRect(from, 0, size, height);
    }
    c.transform(1 - squash * 0.02, 0, -squash * 0.012, 1, squash * 8, 0);
    c.drawImage(page.image, 0, 0, width, height);
    c.restore();
  };

  cat.size = big + 1;
  cat.visible = true;
  cat.snap(1);
  cat.y = ground(view);
  const behind = 24 * cat.size;
  const follow = () => (cat.x = x - behind);
  follow();
  cat.set("push");
  cat.say(arrival(world.visits), 1.4);

  const stops = [0.05, 0.16, 0.31, 0.5, 0.64];
  for (let i = 0; i < stops.length; i++) {
    const from = x;
    const to = stops[i] * width;
    cat.seek(0);
    fx.shake = 5 + i * 2;
    fx.dust(from - 6, height - 8, 5);
    yield* tween(0.52 - i * 0.045, (k) => {
      cat.seek(k * 0.5);
      x = from + (to - from) * (1 - (1 - k) ** 3);
      squash = Math.sin(k * Math.PI);
      follow();
    });
    if (i === 2) cat.say(PUSHING, 1.5);
    yield* tween(0.16, (k) => {
      cat.seek(0.5 + k * 0.5);
      follow();
    });
  }

  // It teeters...
  cat.set("look");
  yield* tween(0.75, (k) => {
    tilt = Math.sin(k * 9) * 0.018 * (1 - k) + 0.02 * k;
  });
  cat.set("swat");
  yield* wait(0.17);
  fx.shake = 3;
  cat.say(PUSHED, 1.2);
  let spin = 0.25;
  let drop = 0;
  while (fallY < height * 1.5) {
    const dt = yield;
    spin += 2.4 * dt;
    tilt += spin * dt;
    fallX += (140 + spin * 160) * dt;
    if (tilt > 0.42) {
      drop += 3400 * dt;
      fallY += drop * dt;
    }
  }
  world.layer = null;
  fx.shake = 16;
  fx.dust(width - 20, height, 24);
  cat.set("look");
  yield* wait(0.7);
  cat.set("groom");
  yield* wait(0.9);
  yield* intoRoom(world);
}
