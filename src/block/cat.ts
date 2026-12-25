/* Rory on the block page's canvas: where she is, how big, and what she is saying. */
import { createActor, type Facing } from "../pet/actor";
import { createSprite } from "../pet/sprite";
import { type AnimName, draw, type Frame, GROUND, poseAt, WIDTH, HEIGHT } from "../rory";
import { clamp } from "../rory/math";

export function createCat() {
  const actor = createActor("idle", -1);
  const sprite = createSprite();
  let frame: Frame = draw(actor.pose());
  let line = "";
  let lineLeft = 0;

  const cat = {
    x: 0,
    y: 0,
    size: 3,
    visible: false,
    onPillow: false,
    /** With reduced motion she changes pose but does not animate. */
    still: false,
    /** Afterimages left by a leap. */
    ghosts: [] as { x: number; y: number; left: number }[],

    get anim() {
      return actor.anim;
    },
    get phase() {
      return actor.phase;
    },
    get face() {
      return actor.face;
    },
    get frame() {
      return frame;
    },
    set: (anim: AnimName, at = 0) => actor.play(anim, at),
    seek: (phase: number) => actor.seek(phase),
    turn: (direction: number) => actor.look(direction),
    snap: (direction: Facing) => actor.snap(direction),

    say(text: string, secs = 1.8) {
      line = text;
      lineLeft = secs;
    },
    hush: () => (lineLeft = 0),

    /** Screen position of a point in her current frame. */
    at: (x: number, y: number) => ({
      x: cat.x + actor.face * (x - WIDTH / 2) * cat.size,
      y: cat.y + (y - GROUND) * cat.size,
    }),

    /** Whether a click lands on her. */
    under: (x: number, y: number) =>
      cat.visible && Math.abs(x - cat.x) < 26 * cat.size && y > cat.y - 52 * cat.size && y < cat.y,

    /** `from` is where she was last frame, so her feet keep pace with the ground. */
    step(dt: number, from: number) {
      // Airborne, the script sets the phase to match the arc.
      actor.advance(dt, {
        distance: Math.abs(cat.x - from) / cat.size,
        hold: actor.anim === "air",
      });
      lineLeft -= dt;
      cat.ghosts = cat.ghosts.filter((g) => (g.left -= dt) > 0);
    },

    draw(c: CanvasRenderingContext2D) {
      if (!cat.visible) return;
      frame = draw(cat.still ? poseAt(actor.anim, 0) : actor.pose());
      sprite.draw(frame, actor.face);
      const k = cat.size;
      const paint = (x: number, y: number) =>
        c.drawImage(
          sprite.canvas,
          Math.round(x - (WIDTH / 2) * k),
          Math.round(y - GROUND * k),
          WIDTH * k,
          HEIGHT * k,
        );
      c.imageSmoothingEnabled = false;
      for (const ghost of cat.ghosts) {
        c.globalAlpha = Math.min(1, ghost.left * 2.4);
        paint(ghost.x, ghost.y);
      }
      c.globalAlpha = 1;
      paint(cat.x, cat.y);
    },

    drawBubble(c: CanvasRenderingContext2D, width: number) {
      if (lineLeft <= 0 || !cat.visible) return;
      c.font = "700 22px 'Pixelify Sans', ui-monospace, monospace";
      const w = c.measureText(line).width + 28;
      const x = clamp(cat.x - w / 2, 12, width - w - 12);
      const lying = actor.anim === "sleep" || actor.anim === "guard";
      const y = Math.max(10, cat.y - (lying ? 38 : 62) * cat.size - 44);
      c.fillStyle = "#2e1d1a";
      c.fillRect(x - 4, y, w + 8, 40);
      c.fillRect(x, y - 4, w, 48);
      c.fillStyle = "#fff";
      c.fillRect(x, y, w, 40);
      c.fillStyle = "#2e1d1a";
      c.fillText(line, x + 14, y + 27);
    },
  };
  return cat;
}

export type Cat = ReturnType<typeof createCat>;
