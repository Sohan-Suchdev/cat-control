/* Evening: a blue dusk over the painted room, lifted by the lamp in soft steps. */
import type { View } from "../view";
import type { Camera } from "./camera";
import { lampSpot, type Water } from "./furniture";
import type { Context } from "./pixels";

export interface Lit {
  /** The window's glass: its sky and lit windows keep their own light. */
  window: [number, number, number, number];
  /** So does the whole fish tank. */
  water?: Water;
}

const inside = (x: number, y: number, [left, top, w, h]: Lit["window"]) =>
  x >= left && x < left + w && y >= top && y < top + h;

export function dusk(c: Context, camera: Camera, view: View, { window, water }: Lit) {
  const { roomWidth: width, roomHeight: height } = view;
  const image = c.getImageData(0, 0, width, height);
  const d = image.data;
  const { x: lx, z, tall } = lampSpot(camera, view);
  const [bulbX, bulbY] = camera.point(lx, tall - 20, z);
  const reach = width * 0.62;
  const tank: Lit["window"] | undefined = water && [
    water[0] + 1,
    water[1],
    water[2] - 2,
    water[3] - 7,
  ];

  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // In the window only what is bright or blue glows; the frame and curtains dim.
      if (inside(x, y, window) && (d[i] > 180 || d[i + 2] > d[i + 1] + 20)) continue;
      if (tank && inside(x, y, tank)) continue;
      const q = Math.hypot(x - bulbX, (y - bulbY) * 1.15) / reach;
      const glow = Math.max(0, Math.floor((1 - q) * 12 + ((x + y) & 1) * 0.5)) / 12;
      d[i] *= 0.36 + 0.56 * glow;
      d[i + 1] *= 0.37 + 0.45 * glow;
      d[i + 2] *= 0.55 + 0.14 * glow;
    }

  // The shade itself, lit from inside: the same tapered shape it was drawn with.
  const s = camera.scale(z);
  const top = camera.point(lx, tall, z)[1];
  const bottom = camera.point(lx, tall - 26, z)[1];
  for (let y = Math.floor(top); y < bottom + 3; y++) {
    const k = Math.min(1, Math.max(0, (y - top) / (bottom - top)));
    const half = (10 + k * 8) * s - 1;
    for (let x = Math.ceil(bulbX - half); x < Math.min(width, bulbX + half); x++) {
      const i = (y * width + x) * 4;
      d[i] = d[i] * 1.12 + 14;
      d[i + 1] = d[i + 1] * 1.24 + 16;
      d[i + 2] *= 1.25;
    }
  }
  c.putImageData(image, 0, 0);
}
