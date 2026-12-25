/* Steals the cursor. The real one is only hidden: Esc, or leaving the page, always frees it. */
import { createChase } from "../chase";
import { createFakeCursor } from "../cursor";
import { Cancelled } from "../stage";
import { type MoveScene, pick } from "./context";

const PATIENCE = 30;
const NO_MOUSE = 6;

export const chaseCursor: MoveScene = async ({ stage, layer, signal, onCaught }) => {
  const mouse = { x: 0, y: 0, vx: 0, present: false, at: 0 };
  const fake = createFakeCursor(layer);
  const listeners = new AbortController();
  let escaped = false;
  const free = () => {
    listeners.abort();
    fake.hide();
    document.body.classList.remove("hunted");
    stage.driven = false;
  };
  const escape = () => (escaped = true);
  signal.addEventListener("abort", free);

  const options = { signal: listeners.signal };
  addEventListener(
    "pointermove",
    (event) => {
      const now = performance.now();
      if (mouse.present)
        mouse.vx = mouse.vx * 0.6 + ((event.clientX - mouse.x) / Math.max(8, now - mouse.at)) * 400;
      Object.assign(mouse, { x: event.clientX, y: event.clientY, at: now, present: true });
    },
    options,
  );
  addEventListener("keydown", (event) => event.key === "Escape" && escape(), options);
  addEventListener("blur", escape, options);
  document.documentElement.addEventListener("pointerleave", escape, options);
  document.addEventListener("visibilitychange", () => document.hidden && escape(), options);

  stage.bubble.say("move your mouse...", 2);
  stage.actor.play("idle");
  let waited = 0;
  await stage.during((dt) => ((waited += dt) > NO_MOUSE || mouse.present || escaped ? "done" : {}));

  if (mouse.present && !escaped) {
    document.body.classList.add("hunted");
    stage.bubble.say("!", 0.8);
    stage.face(mouse.x - stage.position.x);
    const chase = createChase(stage.actor, stage.position, stage.world);
    stage.driven = true;
    let elapsed = 0;
    let taken: { x: number; y: number; k: number } | undefined;
    let released = false;
    await stage.during((dt) => {
      elapsed += dt;
      mouse.vx *= Math.exp(-dt * 8);
      const { frame } = stage;
      const event = chase.step(dt, {
        cursor: mouse,
        mouth: stage.toScreen(frame.anchor!.x, frame.anchor!.y),
        paw: frame.paw && stage.toScreen(...frame.paw),
      });
      Object.assign(stage.position, chase.position);
      if (event === "caught") {
        taken = { x: mouse.x, y: mouse.y, k: 0 };
        onCaught();
        stage.bubble.say(pick(["mine.", "got it.", "thank you."]), 1.6);
      } else if (event === "huff") stage.bubble.say("hold still.", 1.4);

      if (taken) {
        // It slides from where it was caught into her mouth, or under her paws.
        taken.k = Math.min(1, taken.k + dt / 0.16);
        const hold = chase.guarding
          ? stage.toScreen(60, 54)
          : stage.toScreen(frame.anchor!.x - 1, frame.anchor!.y);
        fake.show(
          taken.x + (hold.x - taken.x) * taken.k,
          taken.y + (hold.y - taken.y) * taken.k,
          chase.guarding ? -0.5 : 0.5 * taken.k * stage.actor.face,
        );
      } else fake.show(mouse.x, mouse.y);

      released = event === "released";
      // Once she has it she finishes the show; before that she can lose interest.
      return released || escaped || (!taken && elapsed > PATIENCE) ? "done" : {};
    });
    free();
    stage.position.y = stage.world().floor;
    stage.bubble.say(released ? "fine. have it back." : escaped ? "no fair." : "bored now.", 2.2);
  } else {
    free();
    stage.bubble.say("suit yourself.", 2);
  }
  stage.actor.play("idle");
  if (signal.aborted) throw new Cancelled();
};
