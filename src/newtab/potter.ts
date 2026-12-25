/* A day in her room: a nap or a wash on the pillow, then a stroll across the floor and back. */
import { choose } from "../shared/dialogue";
import { go, type Script, wait, type World } from "../block/script";
import { pillow } from "../block/view";

const between = (from: number, to: number) => from + Math.random() * (to - from);

/** `still` is for reduced motion: she changes what she is doing but stays put. */
export function* potter(world: World, still: () => boolean): Script {
  const { cat } = world;
  function* walk(to: number): Script {
    yield* go(cat, to, "walk", 55 * world.view.unit);
  }
  for (;;) {
    const home = pillow(world.view);
    Object.assign(cat, { y: home.y, size: world.view.unit });
    if (Math.abs(cat.x - home.x) > 1) yield* walk(home.x);
    cat.snap(-1);
    cat.onPillow = true;
    cat.set(choose(["idle", "look", "groom", "sleep"] as const));
    yield* wait(between(3, 8));
    if (still()) continue;
    cat.set("stretch");
    yield* wait(2);
    cat.onPillow = false;
    yield* walk(world.view.width * between(0.18, 0.6));
    cat.set(choose(["idle", "look", "groom", "beg"] as const));
    yield* wait(between(2, 5));
  }
}
