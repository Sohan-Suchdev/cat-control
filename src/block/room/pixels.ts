/* The brushes the room is painted with: chunky pixels, five-tone ramps and dark outlines. */
export type Ramp = readonly [string, string, string, string, string];
export type Context = CanvasRenderingContext2D;

/* Dark to light. */
export const RAMP = {
  wood: ["#3f241a", "#653c28", "#8a5434", "#ad6f43", "#cd925e"],
  teal: ["#123538", "#1d5555", "#2c7a75", "#48a098", "#86cfc2"],
  red: ["#5a1c1d", "#8d2e27", "#c24631", "#e06c4d", "#f5a07c"],
  cream: ["#927654", "#bfa277", "#e0c999", "#f4e4bf", "#fff7e0"],
  gold: ["#6f4512", "#a97019", "#dc9f2c", "#f5c955", "#ffec9f"],
  leaf: ["#1f3a24", "#2f5932", "#457d41", "#69a355", "#9ccb77"],
  grey: ["#474352", "#67636f", "#8d8996", "#b1aebb", "#d9d6de"],
  clay: ["#6a3020", "#944a2e", "#bf6a42", "#d98c60", "#f0b48a"],
  linen: ["#a08a6a", "#c4ad88", "#ddc9a3", "#efe0c0", "#fbf3df"],
} satisfies Record<string, Ramp>;

export const LINE = "#2a1712";

/** The same "random" speckle every time the room is painted. */
export function speckle(seed = 7) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}

export function canvas(width: number, height: number) {
  const element = document.createElement("canvas");
  element.width = Math.max(1, Math.ceil(width));
  element.height = Math.max(1, Math.ceil(height));
  return element;
}

export const context = (element: HTMLCanvasElement) =>
  element.getContext("2d", { willReadFrequently: true })!;

export function dot(c: Context, fill: string, x: number, y: number, w = 1, h = 1) {
  c.fillStyle = fill;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/** A lit, rounded form: tones step from light to dark with a chequered edge between them. */
export function blob(
  c: Context,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  ramp: Ramp,
  flat = 0,
) {
  for (let y = Math.floor(-ry); y <= ry; y++)
    for (let x = Math.floor(-rx); x <= rx; x++) {
      const u = (x + 0.5) / rx;
      const v = (y + 0.5) / ry;
      const d = u * u + v * v;
      if (d > 1) continue;
      let light = (-u * 0.55 - v * 0.75 + Math.sqrt(1 - d) * (0.5 + flat)) * 2 + 1.35;
      light += ((x + y) & 1) * 0.32;
      dot(c, ramp[Math.max(0, Math.min(4, Math.floor(light)))], cx + x, cy + y);
    }
}

export function disc(c: Context, fill: string, cx: number, cy: number, rx: number, ry: number) {
  c.fillStyle = fill;
  for (let j = -Math.floor(ry); j < ry; j++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - ((j + 0.5) / ry) ** 2)));
    if (w) c.fillRect(Math.round(cx - w), Math.round(cy + j), w * 2, 1);
  }
}

/** A flat bevelled block, lit from the top left. */
export function slab(c: Context, x: number, y: number, w: number, h: number, r: Ramp) {
  dot(c, r[2], x, y, w, h);
  dot(c, r[3], x, y, w, Math.max(1, h * 0.3));
  dot(c, r[4], x, y, w, 1);
  dot(c, r[1], x, y + h - Math.max(1, h * 0.22), w, Math.max(1, h * 0.22));
  dot(c, r[3], x, y, 1, h);
  dot(c, r[1], x + w - 2, y + 1, 2, h - 1);
  dot(c, r[0], x + w - 1, y + 2, 1, h - 2);
}

/** Draws a one-pixel dark line round everything opaque on `from`, onto `onto`. */
export function outline(from: Context, onto: Context, width: number, height: number) {
  const { data } = from.getImageData(0, 0, width, height);
  const on = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 120;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)))
        dot(onto, LINE, x, y);
}

/** An outlined object on its own canvas, one pixel larger all round. */
export function cutout(w: number, h: number, paint: (c: Context) => void) {
  const element = canvas(w + 2, h + 2);
  const c = context(element);
  c.translate(1, 1);
  paint(c);
  c.setTransform(1, 0, 0, 1, 0, 0);
  outline(c, c, w + 2, h + 2);
  return element;
}
