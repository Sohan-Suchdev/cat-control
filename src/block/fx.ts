/* Flying scraps, claw marks, the crescent of a slap and the shaking of the screen. */
import { clamp, ease, type Point } from "../rory/math";

export const between = (a = 1, b = 0) => b + Math.random() * (a - b);

export const PAPER = ["#fff", "#fff", "#f4efe2", "#d9d2c2"];
const DUST = ["#fff", "#eadfca", "#cdbb9c"];

interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  colour: string;
  left: number;
}

/** One claw line from `from` to `to`, `delay` seconds after the first. */
export interface Claw {
  from: Point;
  to: Point;
  delay: number;
  weight: number;
  wobble: number;
  normal: Point;
}

interface Cut {
  claws: Claw[];
  width: number;
  age: number;
  bend: (x: number, y: number) => Point;
}

/** A dark-edged white shape. */
function blade(c: CanvasRenderingContext2D, one: Point[], other: Point[], edge: number) {
  c.beginPath();
  for (const [x, y] of [...one, ...other.reverse()]) c.lineTo(x, y);
  c.closePath();
  c.lineWidth = edge;
  c.strokeStyle = "#1c1216";
  c.stroke();
  c.fillStyle = "#fff";
  c.fill();
}

export function createFx() {
  let scraps: Scrap[] = [];
  let cuts: Cut[] = [];
  let swishes: { x: number; y: number; face: number; size: number; age: number }[] = [];
  let shake = 0;

  function burst(x: number, y: number, count: number, speed: number, colours = PAPER) {
    for (let i = 0; i < count; i++) {
      const angle = between(Math.PI * 2);
      const v = between(speed, speed * 0.2);
      scraps.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v - speed * 0.3,
        angle: between(6),
        spin: between(14, -14),
        size: between(16, 5),
        colour: colours[Math.floor(Math.random() * colours.length)],
        left: between(1.3, 0.6),
      });
    }
  }

  function drawClaw(c: CanvasRenderingContext2D, cut: Cut, claw: Claw) {
    const t = cut.age - claw.delay;
    if (t < 0) return;
    const reach = clamp(t / 0.09, 0, 1);
    const fade = t < 0.09 ? 1 : 1 - ease(clamp((t - 0.09) / 0.34, 0, 1));
    const width = cut.width * claw.weight * fade;
    if (width < 0.4) return;
    const one: Point[] = [];
    const other: Point[] = [];
    for (let i = 0; i <= 26; i++) {
      const u = i / 26;
      const [x, y] = cut.bend(
        claw.from[0] + (claw.to[0] - claw.from[0]) * u * reach,
        claw.from[1] + (claw.to[1] - claw.from[1]) * u * reach,
      );
      const m =
        width * Math.sin(Math.PI * u) ** 0.7 * (0.88 + 0.12 * Math.sin(u * 9 + claw.wobble));
      one.push([x + claw.normal[0] * m, y + claw.normal[1] * m]);
      other.push([x - claw.normal[0] * m, y - claw.normal[1] * m]);
    }
    blade(c, one, other, 5);
  }

  /** The slap itself: one short crescent following the paw. */
  function drawSwish(c: CanvasRenderingContext2D, s: (typeof swishes)[number]) {
    const k = s.age / 0.15;
    const width = (1 - k) * 4 * s.size;
    const to = -1.9 + 2.3 * Math.min(1, k * 2.2);
    const one: Point[] = [];
    const other: Point[] = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      const a = -1.9 + (to + 1.9) * u;
      const m = width * Math.sin(u * Math.PI) * 0.5;
      for (const [side, sign] of [
        [one, 1],
        [other, -1],
      ] as const) {
        const radius = 15 * s.size + sign * m;
        side.push([
          s.x + s.face * (Math.cos(a) * radius - 4 * s.size),
          s.y + Math.sin(a) * radius + 6 * s.size,
        ]);
      }
    }
    blade(c, one, other, 4);
  }

  return {
    get shake() {
      return shake;
    },
    set shake(value: number) {
      shake = value;
    },
    burst,
    dust: (x: number, y: number, count = 10) => burst(x, y, count, 260, DUST),
    cut: (claws: Claw[], width: number, bend: Cut["bend"]) =>
      cuts.push({ claws, width, bend, age: 0 }),
    swish: (x: number, y: number, face: number, size: number) =>
      swishes.push({ x, y, face, size, age: 0 }),
    clear() {
      scraps = [];
      cuts = [];
      swishes = [];
      shake = 0;
    },
    step(dt: number) {
      shake *= Math.exp(-dt * 9);
      scraps = scraps.filter((s) => (s.left -= dt) > 0);
      for (const s of scraps) {
        s.vy += 1500 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.angle += s.spin * dt;
      }
      cuts = cuts.filter((cut) => (cut.age += dt) < 0.62);
      swishes = swishes.filter((s) => (s.age += dt) < 0.15);
    },
    draw(c: CanvasRenderingContext2D) {
      for (const cut of cuts) for (const claw of cut.claws) drawClaw(c, cut, claw);
      for (const s of scraps) {
        c.save();
        c.translate(s.x, s.y);
        c.rotate(s.angle);
        c.fillStyle = s.colour;
        c.fillRect(-s.size / 2, -s.size / 2, s.size, s.size * 0.6);
        c.restore();
      }
      for (const s of swishes) drawSwish(c, s);
    },
  };
}

export type Fx = ReturnType<typeof createFx>;
