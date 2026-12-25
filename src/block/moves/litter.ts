/* The letters and pictures of a page, as things that can be slapped off it. */
import { clamp } from "../../rory/math";
import type { Bit, Letter } from "../../shared/messages";
import { between } from "../fx";
import type { Page } from "../page";
import { canvas, context } from "../room/pixels";
import type { World } from "../script";

const INK = ["#e5322d", "#f08a00", "#00998d", "#7a3fd0", "#e23c86", "#2467d8"];

export interface Loose extends Bit {
  letter?: Letter;
  /** A picture's own piece of the page. */
  picture?: HTMLCanvasElement;
  off: boolean;
  resting: boolean;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  zoom: number;
}

const loose = (bit: Bit, letter?: Letter): Loose => ({
  ...bit,
  letter,
  off: false,
  resting: false,
  vx: 0,
  vy: 0,
  angle: 0,
  spin: 0,
  zoom: 1,
});

/** A copy of the page that holes can be made in, and everything that can come out of it. */
export function createLitter({ view, context: c }: World, page: Page) {
  const { width, height, dpr } = view;
  const work = canvas(page.image.width, page.image.height);
  const holes = context(work);
  holes.drawImage(page.image, 0, 0);
  const pixels = context(page.image).getImageData(0, 0, work.width, work.height).data;
  const items = [...page.blocks.map((b) => loose(b)), ...page.letters.map((l) => loose(l, l))];
  const sprites = new Map<string, HTMLCanvasElement>();
  /** How far the emptied page has dropped. */
  let drop = 0;
  let speed = 0;
  let dropping = false;

  /** A letter in a bright colour, big enough to watch fly. */
  function spriteOf({ ch, font, w, h }: Letter) {
    const colour = INK[((ch.charCodeAt(0) + w * 10) | 0) % INK.length];
    const key = font + colour + ch;
    let sprite = sprites.get(key);
    if (!sprite) {
      const zoom = 2.4;
      sprite = canvas((w + 10) * dpr * zoom, h * 1.7 * dpr * zoom);
      const s = context(sprite);
      s.scale(dpr * zoom, dpr * zoom);
      s.font = font;
      s.fillStyle = colour;
      s.textAlign = "center";
      s.textBaseline = "middle";
      s.fillText(ch, (w + 10) / 2, h * 0.85);
      sprites.set(key, sprite);
    }
    return sprite;
  }

  /** The commonest colour just outside a hole, to patch it with. */
  function around(x0: number, y0: number, x1: number, y1: number) {
    const seen = new Map<string, { count: number; colour: string }>();
    let best = { count: 0, colour: "#fff" };
    // A few pixels out, clear of the soft edge a compressed picture leaves.
    const out = 3 * dpr;
    for (let step = 0; step <= 8; step++) {
      const fx = x0 - out + ((x1 - x0 + 2 * out) * step) / 8;
      const fy = y0 - out + ((y1 - y0 + 2 * out) * step) / 8;
      for (const [sx, sy] of [
        [fx, y0 - out],
        [fx, y1 + out],
        [x0 - out, fy],
        [x1 + out, fy],
      ]) {
        const x = clamp(Math.round(sx), 0, work.width - 1);
        const y = clamp(Math.round(sy), 0, work.height - 1);
        const [r, g, b] = pixels.subarray((y * work.width + x) * 4);
        // Nearly equal shades count as one.
        const key = `${r >> 3},${g >> 3},${b >> 3}`;
        const found = seen.get(key) ?? { count: 0, colour: `rgb(${r},${g},${b})` };
        found.count++;
        seen.set(key, found);
        if (found.count > best.count) best = found;
      }
    }
    return best.colour;
  }

  /** Lifts a thing off the page and patches the hole it leaves. */
  function lift(item: Loose) {
    item.off = true;
    const x0 = Math.round((item.x - item.w / 2 - 2) * dpr);
    const y0 = Math.round((item.y - item.h / 2 - 2) * dpr);
    const x1 = Math.round((item.x + item.w / 2 + 2) * dpr);
    const y1 = Math.round((item.y + item.h / 2 + 2) * dpr);
    if (!item.letter) {
      item.picture = canvas(item.w * dpr, item.h * dpr);
      context(item.picture).drawImage(
        page.image,
        -(item.x - item.w / 2) * dpr,
        -(item.y - item.h / 2) * dpr,
      );
    }
    holes.fillStyle = around(x0, y0, x1, y1);
    holes.fillRect(x0, y0, x1 - x0, y1 - y0);
  }

  function move(item: Loose, dt: number) {
    item.vy += 1900 * dt;
    item.x += item.vx * dt;
    item.y += item.vy * dt;
    item.angle += item.spin * dt;
    // Letters bounce and settle along the bottom until the page goes.
    if (item.letter && !dropping && item.y > height - 10 && item.vy > 0) {
      item.y = height - 10 - between(16);
      item.vy *= -0.22;
      item.vx *= 0.5;
      item.spin *= 0.5;
      if (Math.abs(item.vy) < 130) {
        item.vx = item.vy = item.spin = 0;
        item.resting = true;
      }
    }
  }

  function draw(dt: number) {
    if (dropping) {
      speed += 2600 * dt;
      drop += speed * dt;
    }
    c.drawImage(work, 0, drop, width, height);
    for (const item of items) {
      if (!item.off) continue;
      if (!item.resting || dropping) move(item, dt);
      if (item.y > height + 400) continue;
      c.save();
      c.translate(item.x, item.y);
      c.rotate(item.angle);
      if (item.picture) c.drawImage(item.picture, -item.w / 2, -item.h / 2, item.w, item.h);
      else {
        item.zoom = Math.min(2.4, item.zoom + dt * 9);
        const w = (item.w + 10) * item.zoom;
        const h = item.h * 1.7 * item.zoom;
        c.drawImage(spriteOf(item.letter!), -w / 2, -h / 2, w, h);
      }
      c.restore();
    }
  }

  return {
    items,
    draw,
    lift,
    /** Lets go of the page itself, taking whatever had settled with it. */
    drop() {
      dropping = true;
    },
    get gone() {
      return drop >= height + 40;
    },
  };
}
