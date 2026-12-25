/* Catch her three times. She gets quicker with each catch, but always tires if you keep missing,
   and she is a real button, so the keyboard can do it too. */
import { GROUND, WIDTH } from "../rory";
import { Cancelled, type Stage } from "./stage";

const CATCHES = 3;

/** How long she sits still: shorter after each catch, longer the longer you have been trying. */
export const restSecs = (caught: number, trying: number) => 1.3 - caught * 0.3 + trying / 12;

export async function catchGame(stage: Stage, layer: HTMLElement, signal: AbortSignal) {
  const button = document.createElement("button");
  button.id = "catch";
  layer.append(button);
  signal.addEventListener("abort", () => button.remove());

  let caught = 0;
  let pressed = false;
  const label = () => button.setAttribute("aria-label", `Catch Rory, ${caught} of ${CATCHES}`);
  button.onclick = () => (pressed = true);
  label();
  button.focus();

  /** Keeps the button over her. */
  const follow = () => {
    const { scale } = stage;
    Object.assign(button.style, {
      left: `${stage.position.x - (WIDTH / 4) * scale}px`,
      top: `${stage.position.y - GROUND * 0.55 * scale}px`,
      width: `${(WIDTH / 2) * scale}px`,
      height: `${GROUND * 0.55 * scale}px`,
    });
    if (!signal.aborted && button.isConnected) requestAnimationFrame(follow);
  };
  follow();
  stage.bubble.say(`0 / ${CATCHES}`, 1.5);

  let since = performance.now();
  while (caught < CATCHES) {
    const { floor, width, scale } = stage.world();
    const x = 30 * scale + Math.random() * (width - 60 * scale);
    const y = Math.random() < 0.5 ? floor : floor - Math.random() * floor * 0.5;
    await stage.go({ x, y }, (180 + caught * 50) * stage.scale);
    const trying = (performance.now() - since) / 1000;
    let rested = 0;
    stage.actor.play("idle");
    // A press counts whether she is sitting or mid-leap.
    await stage.during((dt) =>
      pressed || (rested += dt) > restSecs(caught, trying) ? "done" : {},
    );
    if (!pressed) continue;
    caught++;
    since = performance.now();
    label();
    stage.bubble.say(`${caught} / ${CATCHES}`, 1.5);
    await stage.act("alert", 0.7);
    pressed = false;
  }
  button.remove();
  if (signal.aborted) throw new Cancelled();
  stage.bubble.say("fine.", 2);
}
