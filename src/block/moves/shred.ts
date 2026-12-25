/* Claw slash: three leaps across the page, a held breath, then it all comes down. */
import { clamp, type Point } from "../../rory/math";
import { arrival, SLASH_IMPOSSIBLE, SLASHED } from "../../shared/dialogue";
import { between, type Claw, PAPER } from "../fx";
import type { Page } from "../page";
import { cling, go, ground, leap, type Script, wait, type World } from "../script";
import { intoRoom } from "./room";
import { area, createBend, cutPoly, tornPath } from "./tear";

interface Piece {
  shape: Point[];
  path: Path2D;
  centre: Point;
  /* Where it has slid to, and where it is heading. */
  x: number;
  y: number;
  angle: number;
  toX: number;
  toY: number;
  toAngle: number;
  /* Once falling. */
  delay: number;
  vx: number;
  vy: number;
  spin: number;
  flip: number;
  flipSpeed: number;
}

function createSheet(world: World, page: Page) {
  const { view, fx, context: c } = world;
  const { width, height } = view;
  const bend = createBend([between(6), between(6), between(6), between(6)]);
  const pattern = c.createPattern(page.image, "no-repeat")!;
  pattern.setTransform(new DOMMatrix().scale(1 / view.dpr));
  const centreOf = (shape: Point[]): Point => [
    shape.reduce((s, p) => s + p[0], 0) / shape.length,
    shape.reduce((s, p) => s + p[1], 0) / shape.length,
  ];
  const piece = (shape: Point[], from?: Piece): Piece => ({
    x: 0,
    y: 0,
    angle: 0,
    toX: 0,
    toY: 0,
    toAngle: 0,
    delay: 0,
    vx: 0,
    vy: 0,
    spin: 0,
    flip: 0,
    flipSpeed: 0,
    ...from,
    shape,
    centre: centreOf(shape),
    path: tornPath(shape, bend, width, height),
  });
  let pieces = [
    piece([
      [0, 0],
      [width, 0],
      [width, height],
      [0, height],
    ]),
  ];
  let falling: number | undefined;

  /** One swipe: the claws start at slightly different moments, spread unevenly and wander. */
  function slash([x1, y1]: Point, [x2, y2]: Point, claws = 3) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const normal: Point = [-(y2 - y1) / length, (x2 - x1) / length];
    const gap = clamp(Math.min(width, height) * 0.095, 36, 96);
    const lines: Claw[] = Array.from({ length: claws }, (_, i) => {
      const o = (i - (claws - 1) / 2) * gap + between(0.22, -0.22) * gap;
      const e = o * between(1.25, 0.85) + between(0.18, -0.18) * gap;
      const a = between(0.05, -0.02);
      const b = between(1.02, 0.95);
      return {
        from: [x1 + normal[0] * o + (x2 - x1) * a, y1 + normal[1] * o + (y2 - y1) * a],
        to: [x1 + (x2 - x1) * b + normal[0] * e, y1 + (y2 - y1) * b + normal[1] * e],
        delay: between(0.045),
        weight: between(1.1, 0.8),
        wobble: between(9),
        normal,
      };
    });
    fx.cut(lines, gap * 0.24, bend);
    for (const { from, to } of lines) {
      const size = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const ax = -(to[1] - from[1]) / size;
      const ay = (to[0] - from[0]) / size;
      const apart = between(9, 5);
      pieces = pieces.flatMap((old) =>
        cutPoly(old.shape, from[0], from[1], ax, ay)
          .filter((shape) => area(shape) >= 30)
          .map((shape) => {
            const [cx, cy] = centreOf(shape);
            const side = Math.sign((cx - from[0]) * ax + (cy - from[1]) * ay);
            return piece(shape, {
              ...old,
              toX: old.toX + ax * side * apart,
              toY: old.toY + ay * side * apart,
              toAngle: old.toAngle + between(0.014, -0.014),
            });
          }),
      );
    }
    for (let i = 0; i < 5; i++)
      fx.burst(x1 + ((x2 - x1) * i) / 4, y1 + ((y2 - y1) * i) / 4, 5, 560, PAPER);
    fx.shake = 9;
  }

  function fall() {
    for (const p of pieces) {
      p.delay = between(0.38) + (1 - p.centre[1] / height) * 0.34;
      p.vx = (p.centre[0] - width / 2) * between(0.75, 0.1) + between(90, -90);
      p.vy = -between(260, 20);
      p.spin = between(3, -3);
      p.flip = 0.001;
      p.flipSpeed = between(6, -6);
    }
    falling = 0;
  }

  function draw(dt: number) {
    if (pieces.length === 1) return c.drawImage(page.image, 0, 0, width, height);
    if (falling !== undefined) falling += dt;
    for (const p of pieces) {
      if (falling === undefined || falling < p.delay) {
        const k = Math.min(1, dt * 22);
        p.x += (p.toX - p.x) * k;
        p.y += (p.toY - p.y) * k;
        p.angle += (p.toAngle - p.angle) * k;
      } else {
        p.vy += 2300 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        p.flip += p.flipSpeed * dt;
      }
      if (p.centre[1] + p.y > height + 300) continue;
      c.save();
      c.translate(p.centre[0] + p.x, p.centre[1] + p.y);
      c.rotate(p.angle);
      // A falling piece turns over, showing the back of the paper.
      const turn = p.flip ? Math.cos(p.flip) : 1;
      c.scale(Math.abs(turn) < 0.06 ? 0.06 : turn, 1);
      c.translate(-p.centre[0], -p.centre[1]);
      c.fillStyle = turn < 0 ? "#efe3c8" : pattern;
      c.fill(p.path);
      c.strokeStyle = "#fffdf6";
      c.lineWidth = 2.5;
      c.stroke(p.path);
      c.restore();
    }
  }

  return { slash, fall, draw };
}

export function* shred(world: World, page: Page): Script {
  const { view, cat, fx } = world;
  const { width, height, big } = view;
  const sheet = createSheet(world, page);
  world.layer = sheet.draw;
  const jitter = (q: number) => between(q, -q);
  const high = Math.min(height * 0.62, 62 * big);
  const floor = ground(view);

  cat.size = big;
  cat.visible = true;
  cat.x = width + 30 * big;
  cat.y = floor;
  cat.snap(-1);
  cat.say(arrival(world.visits), 1.4);
  yield* go(cat, width - 34 * big);
  cat.set("alert");
  yield* wait(0.42);
  cat.set("wiggle");
  yield* wait(0.4);

  yield* leap(cat, width - 34 * big, high, 0.26, 40);
  yield* cling(world, 1);
  sheet.slash([width * (0.95 + jitter(0.04)), -30], [width * (0.12 + jitter(0.08)), height * 1.02]);
  yield* leap(cat, 28 * big, floor, 0.26, 20, true);
  fx.dust(cat.x, cat.y);
  cat.set("land");
  yield* wait(0.2);

  yield* leap(cat, 34 * big, high, 0.26, 40);
  yield* cling(world, -1);
  sheet.slash([width * (0.06 + jitter(0.04)), -30], [width * (0.86 + jitter(0.08)), height * 1.02]);
  yield* leap(cat, width - 28 * big, floor, 0.28, 20, true);
  fx.dust(cat.x, cat.y);
  cat.set("land");
  yield* wait(0.22);
  cat.set("wiggle");
  yield* wait(0.3);

  sheet.slash([width + 30, height * (0.42 + jitter(0.06))], [-30, height * (0.6 + jitter(0.06))]);
  yield* leap(cat, 28 * big, floor, 0.34, height * 0.3, true);
  fx.dust(cat.x, cat.y, 12);
  cat.set("land");
  yield* wait(0.2);
  cat.turn(1);
  cat.set("idle");

  yield* wait(0.28);
  sheet.fall();
  fx.shake = 5;
  yield* wait(0.5);
  fx.shake = 9;
  fx.dust(width * 0.3, height, 16);
  fx.dust(width * 0.7, height, 16);
  yield* wait(0.75);
  world.layer = null;
  cat.say(Math.random() < 0.5 ? SLASHED : SLASH_IMPOSSIBLE, 1.4);
  yield* wait(0.8);
  yield* intoRoom(world);
}
