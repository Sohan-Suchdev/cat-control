/* The leap onto a search box and back, as positions over time. */
import { ANIMS, type AnimName, GROUND, WIDTH } from "../rory";

interface Point {
  x: number;
  y: number;
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const LEAP = 0.45;
const SLAP = ANIMS.swat.secs;
/** When in the whole performance her paw connects. */
export const HIT_AT = LEAP + SLAP * 0.5;

/** `home` and the result are the top left of her frame. */
export function planPounce(home: Point, field: Box, scale: number) {
  /* Her paw lands about 21 art pixels in front of her and 13 above the ground. */
  const contact = field.left + Math.min(field.width, 160) / 2;
  const face = contact - 40 * scale > 0 ? 1 : -1;
  const target = {
    x: contact - face * 21 * scale - (WIDTH / 2) * scale,
    y: field.top + field.height / 2 + 13 * scale - GROUND * scale,
  };
  const arc = (from: Point, to: Point, u: number): Point => ({
    x: from.x + (to.x - from.x) * u,
    y: from.y + (to.y - from.y) * u - 60 * u * (1 - u) * scale,
  });

  return {
    face: face as 1 | -1,
    at(secs: number): { position: Point; anim: AnimName; done: boolean } {
      if (secs < LEAP)
        return { position: arc(home, target, secs / LEAP), anim: "leap", done: false };
      if (secs < LEAP + SLAP) return { position: target, anim: "swat", done: false };
      const back = Math.min(1, (secs - LEAP - SLAP) / LEAP);
      return { position: arc(target, home, back), anim: "air", done: back === 1 };
    },
  };
}
