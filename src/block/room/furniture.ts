/* The things standing on her floor. */
import { pillowX, type View } from "../view";
import { plantArt } from "./plant";
import type { Camera } from "./camera";
import { type Context, disc, dot, type Ramp, RAMP, speckle } from "./pixels";

const WATER: Ramp = ["#1d5a6e", "#24708a", "#2f8aa3", "#7cc4cf", "#b9e6ea"];
const CUSHION: Ramp = ["#6b1a1e", "#982a2a", "#c23a35", "#dc5a4b", "#f08a74"];

/** Left, top, width and height of the water the fish swim in. */
export type Water = [number, number, number, number];

/** A low cabinet with a fish tank, books and a little pot. Returns where the fish swim. */
export function cabinet(camera: Camera): Water {
  const { box, drum, thing, shade } = camera;
  const { wood, gold, linen, leaf, cream } = RAMP;
  const rnd = speckle(3);
  let water: Water = [0, 0, 0, 0];
  shade(0, 34, 74, 38, 0.26);
  thing((c) => {
    for (const x of [-60, 54]) box(c, [x, x + 6], [0, 9], [40, 48], wood);
    const [x, y, w, h] = box(c, [-64, 64], [9, 46], [2, 50], wood);
    dot(c, wood[1], x, y + h - 2, w, 2);
    const door = Math.floor((w - 6) / 3);
    for (let k = 0; k < 3; k++) {
      const a = x + 3 + k * door + (k ? 1 : 0);
      dot(c, wood[1], a, y + 4, door - 2, h - 9);
      dot(c, wood[3], a + 1, y + 5, door - 4, h - 11);
      dot(c, wood[2], a + 2, y + 6, door - 6, h - 13);
      dot(c, gold[3], a + (door >> 1) - 4, y + 9, 7, 2);
      dot(c, gold[1], a + (door >> 1) - 4, y + 11, 7, 1);
    }
  });
  thing((c) => {
    const [x, y, w, h] = box(c, [-26, 26], [46, 80], [12, 42], WATER);
    dot(c, wood[2], x, y, w, 4);
    dot(c, wood[4], x, y, w, 1);
    dot(c, wood[1], x, y + h - 3, w, 3);
    dot(c, wood[3], x, y + h - 3, w, 1);
    for (let j = 0; j < 9; j++) dot(c, "#3a9bb2", x + 1, y + 5 + j, w - 2 - j * 3, 1);
    for (let i = 1; i < w - 1; i++) dot(c, linen[1 + ((rnd() * 3) | 0)], x + i, y + h - 6, 1, 3);
    for (const [a, length, tone] of [
      [6, 15, 2],
      [10, 10, 3],
      [w - 9, 17, 2],
      [w - 13, 9, 3],
    ])
      for (let j = 0; j < length; j++)
        dot(c, leaf[tone], x + a + Math.round(Math.sin(j * 0.6 + a)), y + h - 6 - j, 2, 1);
    dot(c, "#ffffff80", x + 3, y + 7, 1, 12);
    dot(c, "#ffffff50", x + 5, y + 7, 1, 6);
    water = [x, y + 4, w, h];
  });
  thing((c) => {
    let at = -56;
    for (const [w, h, ramp] of [
      [5, 24, RAMP.teal],
      [6, 21, RAMP.clay],
      [5, 25, cream],
      [5, 20, RAMP.grey],
    ] as const) {
      const [x, y, width] = box(c, [at, at + w], [46, 46 + h], [14, 38], ramp);
      dot(c, ramp[4], x + 1, y + 4, width - 2, 1);
      at += w;
    }
  });
  thing((c) => {
    const [x, y] = drum(c, [48, 26], 7, [46, 58], cream);
    for (let i = -6; i <= 6; i += 2)
      for (let j = 0; j < 13 - Math.abs(i); j++)
        dot(c, leaf[2 + (i & 2 ? 1 : 0)], x + i * (1 + j * 0.05), y - j, 2, 1);
  });
  return water;
}

export function catTree(camera: Camera, screenX: number) {
  const { box, drum, thing, shade, point } = camera;
  const { teal, cream, linen } = RAMP;
  const x = (screenX - camera.centre) / 1.07;
  shade(x + 2, 46, 50, 44, 0.26);
  thing((c) => {
    box(c, [x - 40, x + 40], [0, 6], [10, 80], teal);
    drum(c, [x + 23, 46], 5.5, [6, 80], cream, true);
    const [bx, by, w, h] = box(c, [x - 36, x + 4], [6, 46], [16, 72], teal);
    disc(c, teal[4], bx + (w >> 1), by + h * 0.56, w * 0.33, h * 0.37);
    disc(c, "#0e2b2e", bx + (w >> 1), by + h * 0.57, w * 0.29, h * 0.33);
    drum(c, [x - 18, 42], 5.5, [46, 118], cream, true);
    box(c, [x + 3, x + 42], [80, 87], [20, 72], teal);
    box(c, [x - 40, x + 4], [118, 125], [16, 70], teal);
    const [a, b] = point(x - 18, 128, 44);
    linenCushion(c, a, b, linen);
  });
}

function linenCushion(c: Context, x: number, y: number, ramp: Ramp) {
  disc(c, ramp[1], x, y + 1, 21, 6);
  disc(c, ramp[3], x, y, 20, 5);
  disc(c, ramp[4], x - 4, y - 1, 12, 3);
}

export function plant(camera: Camera, c: Context, screenX: number) {
  const [x, y] = camera.point(screenX, 0, 36);
  camera.shade(screenX + 2, 36, 22, 20, 0.26);
  const art = plantArt();
  c.drawImage(art, Math.round(x - art.width / 2 - 4), Math.round(y - art.height + 3));
}

/** Where the lamp stands and how tall it is, for drawing it and for its light at night. */
export const lampSpot = (camera: Camera, view: View) => ({
  x: (view.roomWidth - 22 - camera.centre) / 1.04,
  z: 24,
  tall: Math.min(112, view.floorY - 62),
});

export function lamp(camera: Camera, view: View) {
  const { drum, thing, shade, scale, point } = camera;
  const { wood, gold } = RAMP;
  const { x, z, tall } = lampSpot(camera, view);
  shade(x, z, 18, 18, 0.24);
  thing((c) => {
    drum(c, [x, z], 12, [0, 3], wood);
    drum(c, [x, z], 1.6, [3, tall - 20], wood);
  });
  thing((c) => {
    const s = scale(z);
    const [cx, top] = point(x, tall, z);
    const bottom = point(x, tall - 26, z)[1];
    for (let y = top; y < bottom; y++) {
      const half = (10 + ((y - top) / (bottom - top)) * 8) * s;
      for (let i = -Math.round(half); i < Math.round(half); i++) {
        const q = (i + half) / (2 * half);
        dot(c, gold[q < 0.14 ? 3 : q < 0.6 ? 4 : q < 0.88 ? 3 : 2], cx + i, y);
      }
    }
    disc(c, gold[2], cx, bottom, 18 * s, 3);
    dot(c, gold[3], cx - 15 * s, bottom - 3, 30 * s, 3);
    disc(c, "#fff6cf", cx, top, 10 * s, 2);
  });
}

/** Her red pillow: a plump square cushion, big enough for a loaf. */
export function pillow(camera: Camera, view: View) {
  const { floorAt, thing, shade, point, horizon, eye } = camera;
  const { floorY, groundY, roomWidth, roomHeight } = view;
  const bed = pillowX(view);
  const top = 15;
  const s = (groundY + 2 - horizon) / (eye - top);
  const z0 = 600 * (1 - 1 / s);
  const x0 = (bed - camera.centre) / s;
  const a = 37;
  const b = 34;
  shade(x0 + 2, z0 + 3, a * 1.12, b * 1.2, 0.32);
  thing((c) => {
    // Stacked slices, each a rounded square a little narrower at the top and bottom.
    for (let y = 0; y <= top; y++) {
      const k = 0.88 + 0.12 * Math.sin((Math.PI * (y + 1)) / (top + 2));
      for (let py = floorY - 10; py < roomHeight; py++)
        for (let px = Math.max(0, bed - 80); px < Math.min(roomWidth, bed + 80); px++) {
          const [x, z] = floorAt(px, py, y);
          const u = (x - x0) / (a * k);
          const v = (z - z0) / (b * k);
          const q = Math.abs(u) ** 3.4 + Math.abs(v) ** 3.4;
          if (q > 1) continue;
          if (y < top) {
            dot(c, CUSHION[y < 3 ? 0 : y === 8 ? 4 : y < 8 ? 1 : 2], px, py);
            continue;
          }
          const e = Math.sqrt(u * u + v * v * 1.1);
          const dent = e < 0.62 ? -0.55 * (1 - e / 0.62) : 0;
          const light = 2.55 - u * 0.5 - v * 0.75 + dent - (q > 0.72 ? 0.6 : 0);
          const tone = Math.floor(light + ((px + py) & 1) * 0.3);
          dot(c, CUSHION[Math.max(1, Math.min(4, tone))], px, py);
        }
    }
    // Two gold tassels on the front corners.
    for (const u of [-1, 1]) {
      const [x, y] = point(x0 + u * a * 0.84, 8, z0 + b * 0.88);
      const { gold } = RAMP;
      disc(c, gold[3], x, y, 2.5, 2.5);
      dot(c, gold[2], x - 2, y + 2, 1, 4);
      dot(c, gold[3], x, y + 2, 1, 5);
      dot(c, gold[1], x + 1, y + 2, 1, 4);
    }
  });
}
