/* The canvas: draws the room, whatever is being destroyed and Rory, and runs her current script. */
import { choose, PETTED } from "../shared/dialogue";
import { createCat } from "./cat";
import { between, createFx } from "./fx";
import { lounge, sitAtHome } from "./moves/room";
import { context } from "./room/pixels";
import { paintRoom, swim } from "./room/paint";
import type { Script, World } from "./script";
import { measure, pillow } from "./view";

/** Frames a second when nothing but pottering is going on. */
const IDLE_RATE = 20;

export function createStage(element: HTMLCanvasElement, sign: () => void, night: () => boolean) {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const c = context(element);
  const world: World = {
    view: measure(),
    cat: createCat(),
    fx: createFx(),
    context: c,
    mouse: { x: 0, y: 0 },
    layer: null,
    above: null,
    dark: 1,
    visits: 1,
    sign,
  };
  const { cat, fx } = world;
  let room = paintRoom(world.view, night());
  let script: Script | undefined;
  let calm = false;
  let time = 0;
  let last = performance.now();

  function size() {
    const { width, height, dpr } = world.view;
    element.width = width * dpr;
    element.height = height * dpr;
  }

  function frame(dt: number) {
    const { width, height, dpr, unit } = world.view;
    time += dt;
    const from = cat.x;
    if (script?.next(dt).done) rest();
    cat.still = still.matches;
    cat.step(dt, from);
    fx.step(dt);

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = "#130c14";
    c.fillRect(0, 0, width, height);
    const shake = still.matches ? 0 : fx.shake;
    c.translate(between(shake, -shake), between(shake, -shake));
    c.imageSmoothingEnabled = false;
    c.drawImage(room.picture, 0, 0, room.picture.width * unit, room.picture.height * unit);
    if (room.fish) swim(c, room.fish, still.matches ? 0 : time, unit);
    if (world.dark) {
      c.globalAlpha = world.dark * 0.95;
      c.fillStyle = "#120a16";
      c.fillRect(-40, -40, width + 80, height + 80);
      c.globalAlpha = 1;
    }
    world.layer?.(dt);
    c.imageSmoothingEnabled = false;
    cat.draw(c);
    world.above?.();
    fx.draw(c);
    cat.drawBubble(c, width);
  }

  function tick(now: number) {
    requestAnimationFrame(tick);
    const dt = (now - last) / 1000;
    if (calm && !fx.shake && dt < 1 / IDLE_RATE) return;
    last = now;
    frame(Math.min(dt, calm ? 0.1 : 0.034));
  }

  /** Starts a script, dropping the one that was playing. */
  function play(next: Script, quiet = false) {
    script = next;
    calm = quiet;
  }

  function rest() {
    play(lounge(world), true);
  }

  /** Puts everything away and leaves her in the lit room, on her pillow. */
  function home() {
    world.layer = world.above = null;
    fx.clear();
    cat.ghosts = [];
    document.body.classList.remove("steal");
    sitAtHome(world);
    cat.set("idle");
  }

  addEventListener("resize", () => {
    world.view = measure();
    size();
    room = paintRoom(world.view, night());
    // A scene laid out for the old size cannot carry on.
    if (world.layer) {
      home();
      sign();
      rest();
    } else if (cat.onPillow) Object.assign(cat, { ...pillow(world.view), size: world.view.unit });
    frame(0);
  });
  addEventListener("pointermove", (e) =>
    Object.assign(world.mouse, { x: e.clientX, y: e.clientY }),
  );
  element.addEventListener("pointerdown", (e) => {
    Object.assign(world.mouse, { x: e.clientX, y: e.clientY });
    if (!world.layer && !world.above && cat.under(e.clientX, e.clientY))
      cat.say(choose(PETTED), 1.6);
  });

  /** Stops the script, leaving her in whatever pose she is given next. */
  function hold() {
    script = undefined;
    calm = true;
  }

  /** Paints the room again, for a new cat in the portrait or a change of theme. */
  function repaint() {
    room = paintRoom(world.view, night());
    frame(0);
  }

  size();
  requestAnimationFrame(tick);
  return { world, play, rest, home, hold, repaint, still };
}

export type Stage = ReturnType<typeof createStage>;
