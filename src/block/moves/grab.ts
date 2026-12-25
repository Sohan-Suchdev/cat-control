/* Cursor grab: straight into her room, and the pointer is gone in under half a second.
   The leap is aimed at wherever the pointer is on every frame, so it cannot be dodged. */
import { clamp } from "../../rory/math";
import { arrival, choose, GIVEN_BACK, GRABBED, HOLDING } from "../../shared/dialogue";
import { drawCursor } from "../cursor";
import { go, type Script, tween, wait, type World } from "../script";
import { pillow } from "../view";
import { sitAtHome } from "./room";

/** How long she sits on it before she gets bored. */
const KEEP_SECS = 6;

export function createGrab(world: World, onCaught: () => void) {
  const { cat, fx, mouse, context: c } = world;
  let stolen = false;
  /** Where the pointer was when she took it, and how far it has got to her paw. */
  let held: { x: number; y: number; k: number } | undefined;

  /** Gives the pointer back. Does nothing if she does not have it. */
  function give() {
    if (!stolen) return false;
    stolen = false;
    world.above = null;
    document.body.classList.remove("steal");
    cat.say(GIVEN_BACK, 2);
    cat.set("idle");
    return true;
  }

  function* run(): Script {
    const { view } = world;
    sitAtHome(world);
    world.sign();
    stolen = true;
    document.body.classList.add("steal");
    cat.set("sleep");
    // Before the pointer has moved, nothing says where it is.
    if (!mouse.x && !mouse.y) Object.assign(mouse, { x: view.width * 0.45, y: view.height * 0.5 });
    world.above = () => drawCursor(c, mouse.x, mouse.y, 1.6);
    yield* wait(0.08);
    if (!stolen) return;
    cat.onPillow = false;
    cat.set("wiggle");
    cat.say(arrival(world.visits), 0.6);
    yield* wait(0.13);
    const from = { x: cat.x, y: cat.y };
    const size = cat.size;
    const side = mouse.x < from.x ? -1 : 1;
    cat.snap(side);
    cat.set("air");
    yield* tween(0.24, (k) => {
      const x = mouse.x - side * 22 * size;
      const y = mouse.y + 22 * size;
      cat.x = from.x + (x - from.x) * k;
      cat.y = from.y + (y - from.y) * k - 90 * Math.sin(k * Math.PI) * (1 - k);
      cat.seek(k * 0.6);
      cat.ghosts.push({ x: cat.x, y: cat.y, left: 0.1 });
    });
    if (!stolen) return;
    held = { x: mouse.x, y: mouse.y, k: 0 };
    onCaught();
    cat.say(choose(GRABBED), 1.4);
    world.above = () => {
      const guarding = cat.anim === "guard";
      const anchor = cat.frame.anchor ?? { x: 60, y: 40 };
      const paw = guarding ? cat.at(60, 54) : cat.at(anchor.x, anchor.y);
      const k = held!.k;
      drawCursor(
        c,
        held!.x + (paw.x - held!.x) * k,
        held!.y + (paw.y - held!.y) * k,
        view.unit * 0.75,
        (guarding ? -0.5 : 0.5 * cat.face) * k,
      );
    };
    const top = cat.y;
    const home = pillow(view);
    yield* tween(clamp(Math.sqrt(Math.abs(home.y - top) / 900), 0.12, 0.5), (k) => {
      cat.y = top + (home.y - top) * k * k;
      held!.k = Math.min(1, k * 3);
      cat.seek(0.6 + k * 0.4);
    });
    held.k = 1;
    fx.dust(cat.x, cat.y, 8);
    if (!stolen) return;
    yield* go(cat, home.x, "carry", 620);
    cat.onPillow = true;
    cat.turn(-1);
    cat.set("guard");
    cat.say(HOLDING, 3);
    yield* wait(KEEP_SECS);
    give();
    if (!world.remark) return;
    yield* wait(2.2);
    cat.say(world.remark, 3.4);
  }

  return { run, give };
}
