/* Renders the toolbar icons from the rig, so they always match her. */
import { crc32, deflateSync } from "node:zlib";
import { opaqueBounds } from "../src/pet/sprite";
import { drawPortrait } from "../src/rory/portrait";
import { rgb, WIDTH } from "../src/rory/raster";

/** Her face scaled into a square, averaging the art pixels each output pixel covers. */
export function iconPixels(size: number): Uint8Array {
  const face = drawPortrait();
  const box = opaqueBounds(face);
  const side = Math.max(box.right - box.left, box.bottom - box.top);
  const left = (box.left + box.right - side) / 2;
  const top = (box.top + box.bottom - side) / 2;
  const step = side / size;
  const out = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const x0 = left + x * step;
      const y0 = top + y * step;
      const sum = [0, 0, 0];
      let covered = 0;
      for (let v = Math.floor(y0); v < y0 + step; v++)
        for (let u = Math.floor(x0); u < x0 + step; u++) {
          const area =
            (Math.min(u + 1, x0 + step) - Math.max(u, x0)) *
            (Math.min(v + 1, y0 + step) - Math.max(v, y0));
          const colour = face.pixels[v * WIDTH + u];
          if (!colour || area <= 0) continue;
          rgb(colour).forEach((c, i) => (sum[i] += c * area));
          covered += area;
        }
      if (covered === 0) continue;
      const alpha = Math.round((covered / (step * step)) * 255);
      out.set(
        [...sum.map((c) => Math.round(c / covered)), Math.min(255, alpha)],
        (y * size + x) * 4,
      );
    }
  return out;
}

function chunk(type: string, data: Uint8Array) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

export function png(size: number, rgba: Uint8Array): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8 bits a channel, RGBA

  // Every row is prefixed with filter type 0.
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++)
    rows.set(rgba.subarray(y * size * 4, (y + 1) * size * 4), y * (size * 4 + 1) + 1);

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

export const ICON_SIZES = [16, 32, 48, 128];
