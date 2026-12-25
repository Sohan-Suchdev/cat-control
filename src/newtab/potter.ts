/* A day in her room: a nap or a wash on the pillow, then a stroll across the floor and back. */
import { choose } from "../shared/dialogue";
import { go, leap, type Script, wait, type World } from "../block/script";
import { pillow } from "../block/view";

const between = (from: number, to: number) => from + Math.random() * (to - from);

/** `still` is for reduced motion: she changes what she is doing but stays put. */
export function* potter(world: World, still: () => boolean): Script {
  const { cat } = world;
  /** The floorboards, a cushion's height below where she sits. */
  const floor = () => (world.view.groundY + 15) * world.view.unit;
  function* walk(to: number): Script {
    cat.y = floor();
    yield* go(cat, to, "walk", 55 * world.view.unit);
  }
  /** The spot beside the pillow that she hops down to and back up from. */
  const beside = () => pillow(world.view).x - 48 * world.view.unit;
  for (;;) {
    cat.size = world.view.unit;
    if (!cat.onPillow) {
      yield* walk(beside());
      const home = pillow(world.view);
      yield* leap(cat, home.x, home.y, 0.4, 16 * world.view.unit);
    }
    Object.assign(cat, pillow(world.view));
    cat.snap(-1);
    cat.onPillow = true;
    cat.set(choose(["idle", "look", "groom", "sleep"] as const));
    yield* wait(between(3, 8));
    if (still()) continue;
    cat.set("stretch");
    yield* wait(2);
    cat.onPillow = false;
    yield* leap(cat, beside(), floor(), 0.4, 14 * world.view.unit);
    yield* walk(world.view.width * between(0.18, 0.55));
    cat.set(choose(["idle", "look", "groom", "beg"] as const));
    yield* wait(between(2, 5));
  }
}
