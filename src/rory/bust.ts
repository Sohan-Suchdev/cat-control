/* Head and shoulders, front on, for the portrait on her wall. */
import { wearing } from "./cats";
import type { Material } from "./coat";
import { ink } from "./face";

export const BUST_WIDTH = 39;
export const BUST_HEIGHT = 37;

/** A spot of fur: what it is made of and which way its surface faces. */
type Spot = [mat: Material, nx: number, ny: number] | null;

const EYE = ["..kkk..", ".kgggk.", "kgWWegk", "kgWeegk", "kgeeegk", "kGgewGk", ".kGGGk."];

const BELL: [x: number, y: number, fill: string][] = [
  [0, 0, "#ffec9f"],
  [1, 0, "#f5c955"],
  [-1, 1, "#f5c955"],
  [0, 1, "#f5c955"],
  [1, 1, "#dc9f2c"],
  [2, 1, "#a97019"],
  [0, 2, "#6f4512"],
  [1, 2, "#a97019"],
];

const MOUTH = [
  [19, 23],
  [18, 24],
  [17, 24],
  [16, 23],
  [20, 24],
  [21, 24],
  [22, 23],
];

export function drawBust() {
  const { coat, colours } = wearing();
  const pixels = new Array<string | null>(BUST_WIDTH * BUST_HEIGHT).fill(null);
  const put = (x: number, y: number, fill: string) => {
    if (x >= 0 && x < BUST_WIDTH && y >= 0 && y < BUST_HEIGHT) pixels[y * BUST_WIDTH + x] = fill;
  };

  const head = (x: number, y: number): Spot => {
    const hx = (x - 19) / 13.6;
    const hy = (y - 17.5) / 10.6;
    if (Math.abs(hx) ** 2.2 + Math.abs(hy) ** 2.2 <= 1)
      return [coat.head((x - 19) * 0.8 + 0.6, (y - 17.5) * 0.86), hx * 0.85, hy * 0.85];
    for (const side of [-1, 1]) {
      const u = (x - 19) * side;
      const t = (y - 1) / 11;
      if (t < 0 || t > 1) continue;
      const centre = 10.4 - t * 2.2;
      const half = 0.5 + t * 5;
      if (Math.abs(u - centre) > half) continue;
      const pink = Math.abs(u - centre + 0.4) < half - 2.4 && t > 0.28;
      return [pink ? "pnk" : coat.ears[side < 0 ? 0 : 1], side * 0.2, -0.2];
    }
    return null;
  };

  const shoulders = (x: number, y: number): Spot => {
    const t = (y - 25) / 12;
    if (t < 0) return null;
    const u = (x - 19) / (9.5 + Math.sqrt(t) * 5);
    if (Math.abs(u) > 1) return null;
    const bib = Math.abs(u) < 0.36 - t * 0.05;
    const mat = bib ? "crm" : coat.body(u < 0 ? 0.3 : 0.62, -0.3 + Math.abs(u) * 0.4);
    return [mat, u * 0.7, -0.05 + t * 0.3];
  };

  for (const part of [shoulders, head])
    for (let y = 0; y < BUST_HEIGHT; y++)
      for (let x = 0; x < BUST_WIDTH; x++) {
        const spot = part(x, y);
        if (!spot) continue;
        const [mat, nx, ny] = spot;
        const edge =
          !part(x - 1, y) ||
          !part(x + 1, y) ||
          (y > 0 && !part(x, y - 1)) ||
          (part === head && !part(x, y + 1));
        const light = -ny * 0.8 - nx * 0.35;
        put(x, y, colours[mat][edge ? 3 : light > 0.45 ? 2 : light < -0.5 ? 0 : 1]);
      }

  // Collar and bell.
  for (let x = 11; x <= 27; x++) {
    const y = 28 + Math.round(1.6 * (1 - ((x - 19) / 8) ** 2));
    put(x, y, "#e06c4d");
    put(x, y + 1, "#8d2e27");
  }
  for (const [x, y, fill] of BELL) put(18 + x, 31 + y, fill);

  const inks = ink();
  for (const centre of [13, 25])
    EYE.forEach((row, j) =>
      [...row].forEach((letter, i) => {
        if (letter !== ".") put(centre - 3 + i, 13 + j, inks[letter]);
      }),
    );

  // Nose, mouth and whiskers.
  for (const x of [18, 19, 20]) put(x, 21, "#d97f7a");
  put(19, 22, "#b05e5b");
  for (const [x, y] of MOUTH) put(x, y, colours.crm[3]);
  for (const side of [-1, 1])
    for (let i = 0; i < 5; i++) {
      put(19 + side * (9 + i), 21 - (i >> 2), "#f6ecdc");
      put(19 + side * (9 + i), 23 + (i >> 2), "#f6ecdc");
    }
  return { width: BUST_WIDTH, height: BUST_HEIGHT, pixels };
}
