/* A blocked name typed into the box: she springs up from her room, slaps it out and drops back.
   For the leap she is drawn over the panel, on a canvas of her own. */
import type { Cat } from "../block/cat";
import { HIT_AT, planPounce } from "../content/pounce";
import { createActor } from "../pet/actor";
import { createSprite } from "../pet/sprite";
import { draw, GROUND, WIDTH } from "../rory";

export function pounceOn(cat: Cat, field: DOMRect, slap: () => void, done: () => void) {
  const scale = cat.size;
  const home = { x: cat.x - (WIDTH / 2) * scale, y: cat.y - GROUND * scale };
  const plan = planPounce(home, field, scale);
  const actor = createActor("leap", plan.face);
  const sprite = createSprite();
  sprite.resize(scale);
  Object.assign(sprite.canvas.style, { position: "fixed", pointerEvents: "none", zIndex: "2" });
  document.body.append(sprite.canvas);
  cat.visible = false;

  const started = performance.now();
  let last = started;
  let hit = false;
  function frame(now: number) {
    const secs = (now - started) / 1000;
    const step = plan.at(secs);
    actor.play(step.anim);
    actor.advance(Math.max(0, now - last) / 1000);
    last = now;
    sprite.draw(draw(actor.pose()), actor.face);
    sprite.canvas.style.left = `${step.position.x}px`;
    sprite.canvas.style.top = `${step.position.y}px`;
    if (!hit && secs >= HIT_AT) {
      hit = true;
      slap();
    }
    if (!step.done) return void requestAnimationFrame(frame);
    sprite.canvas.remove();
    cat.visible = true;
    done();
  }
  frame(started);
}
