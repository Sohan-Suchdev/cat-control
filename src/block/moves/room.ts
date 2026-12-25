/* Life in her room: walking home after the damage, the lights coming on, and pottering about. */
import { choose, LIGHTS_ON } from "../../shared/dialogue";
import { clamp, ease } from "../../rory/math";
import { grow, type Script, tween, wait, type World } from "../script";
import { pillow } from "../view";

export function sitAtHome(world: World) {
  const { cat, view } = world;
  world.dark = 0;
  const home = pillow(view);
  Object.assign(cat, { ...home, size: view.unit, visible: true, onPillow: true });
  cat.snap(-1);
}

/** She strolls to her pillow, the lights flicker on and the sign drops. */
export function* intoRoom(world: World): Script {
  const { cat, view } = world;
  const from = { x: cat.x, y: cat.y, size: cat.size };
  const home = pillow(view);
  cat.turn(Math.sign(home.x - from.x) || 1);
  cat.set("trot");
  yield* tween(clamp(Math.abs(home.x - from.x) / 620, 0.45, 1.3), (k) => {
    cat.x = from.x + (home.x - from.x) * k;
    cat.y = from.y + (home.y - from.y) * ease(k);
    cat.size = grow(from.size, view.unit, ease(k));
  });
  cat.size = view.unit;
  cat.onPillow = true;
  cat.set("idle");
  yield* wait(0.12);
  world.dark = 0.35;
  yield* wait(0.06);
  world.dark = 0.85;
  yield* wait(0.07);
  world.dark = 0;
  world.sign();
  cat.say(world.remark ?? choose(LIGHTS_ON), world.remark ? 3.4 : 2.4);
}

export function* lounge(world: World): Script {
  for (;;) {
    world.cat.set(choose(["idle", "look", "groom", "sleep", "sleep"] as const));
    yield* wait(4 + Math.random() * 3);
  }
}
