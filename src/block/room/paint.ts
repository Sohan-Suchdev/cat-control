/* Rory's room, painted once, by day or by night. Only the fish move afterwards. */
import { pillowX, type View } from "../view";
import { portraitArt, windowArt } from "./art";
import { type Camera, createCamera } from "./camera";
import { cabinet, catTree, lamp, pillow, plant, type Water } from "./furniture";
import { dusk } from "./night";
import { canvas, type Context, context, dot, LINE, RAMP, slab } from "./pixels";

export interface Room {
  picture: HTMLCanvasElement;
  /** Where the fish tank's water is, if the window is wide enough to have one. */
  fish?: Water;
}

const WALL = ["#e6d7b8", "#e9dbbd", "#ecdfc3", "#efe3c9"];
const OAK = ["#c99a68", "#cda06e", "#c59564", "#d1a574"];

function walls(c: Context, { roomWidth: width, floorY }: View) {
  // Plain and warm, a touch lighter towards the lamp.
  for (let y = 0; y < floorY; y++)
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x - width * 0.86, (y - floorY * 0.55) * 1.2) / width;
      const tone = Math.floor(3.6 - d * 4 + ((x + y) & 1) * 0.25);
      dot(c, WALL[Math.max(0, Math.min(3, tone))], x, y);
    }
  slab(c, 0, 0, width, 5, RAMP.linen);
  dot(c, "#cfbd98", 0, 5, width, 1);
  dot(c, "#f7eed9", 0, floorY - 11, width, 11);
  dot(c, "#fffaf0", 0, floorY - 11, width, 1);
  dot(c, "#dccba8", 0, floorY - 9, width, 1);
  dot(c, "#cdb88f", 0, floorY - 2, width, 2);
}

/** Oak boards: each pixel is traced back to its spot on the floor. */
function floor(c: Context, { floorAt, scale }: Camera, view: View) {
  const { roomWidth: width, roomHeight: height, floorY } = view;
  for (let y = floorY; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [fx, z] = floorAt(x, y);
      const u = fx / 30 + 100;
      const board = Math.floor(u);
      const across = u - board;
      const along = z + board * 53;
      const end = ((along % 130) + 130) % 130;
      const pixel = 1 / (30 * scale(z));
      const grain = OAK[(board * 7 + Math.floor(along / 130) * 3) & 3];
      dot(c, across < pixel * 1.1 ? "#a97d50" : end < 1.4 ? "#b08556" : grain, x, y);
      if (across > 0.45 && across < 0.45 + pixel && end > 30 && end < 70) dot(c, "#bd8d5c", x, y);
    }
  c.fillStyle = "rgba(60,28,16,.12)";
  c.fillRect(0, floorY, width, 2);
  c.fillRect(0, floorY, width, 4);
}

/** A true oval lying on the floor. */
function rug(c: Context, { floorAt }: Camera, view: View, wide: boolean) {
  const { roomWidth: width, roomHeight: height, floorY } = view;
  const { teal, linen } = RAMP;
  const rx = wide ? 88 : 58;
  const x0 = wide ? -16 : -20;
  for (let y = floorY; y < height; y++)
    for (let x = 0; x < width; x++) {
      const [fx, z] = floorAt(x, y);
      const u = (fx - x0) / rx;
      const v = (z - 118) / 66;
      const q = Math.sqrt(u * u + v * v);
      if (q > 1.03) continue;
      let tone = linen[3];
      if (q > 1) tone = LINE;
      else if (q > 0.93) tone = teal[2];
      else if (q <= 0.86 && q > 0.8) tone = teal[3];
      else if (q <= 0.8 && v > 0.1 && q > 0.74) tone = linen[2];
      dot(c, tone, x, y);
    }
}

/** `night` is the dark theme; otherwise the window still shows the time of day. */
export function paintRoom(view: View, night = false, hour = new Date().getHours()): Room {
  const { roomWidth: width, roomHeight: height, floorY } = view;
  const picture = canvas(width, height);
  const c = context(picture);
  const camera = createCamera(view, c);
  const wide = width >= 380;
  const day = !night && hour > 6 && hour < 17;

  walls(c, view);
  floor(c, camera, view);
  const [ww, wh] = wide ? [52, 72] : [54, 56];
  const wx = Math.round(width * (wide ? 0.262 : 0.34));
  const wy = wide ? 34 : Math.max(34, floorY - wh - 70);
  const window = windowArt(ww, wh, day);
  c.drawImage(window, wx - (window.width >> 1), wy);
  if (wide) {
    const portrait = portraitArt();
    c.drawImage(portrait, Math.round(width * 0.765 - portrait.width / 2), 40);
  }
  rug(c, camera, view, wide);

  let fish: Room["fish"];
  if (wide) {
    fish = cabinet(camera);
    // The cat tree stands at the left edge, the plant between it and the cabinet.
    catTree(camera, Math.min(58, pillowX(view) - 100));
    plant(camera, c, width * 0.212);
  }
  lamp(camera, view);
  pillow(camera, view);
  if (night)
    dusk(c, camera, view, { window: [wx - (ww >> 1) - 1, wy + 11, ww + 3, wh + 2], water: fish });
  return { picture, fish };
}

/** Two fish and their bubbles, drawn over the painted tank. */
export function swim(c: Context, [a, b]: Water, time: number, unit: number) {
  const block = (fill: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = fill;
    c.fillRect(Math.round(x) * unit, Math.round(y) * unit, w * unit, h * unit);
  };
  for (const [offset, speed, depth, body, shine] of [
    [0, 0.45, 7, "#ef7d2e", "#ffc08a"],
    [2.4, 0.3, 14, "#f5c955", "#fff0b0"],
  ] as const) {
    const q = time * speed + offset;
    const x = a + 28 + Math.sin(q) * 18;
    const y = b + depth + Math.sin(q * 3) * 1.5;
    const heading = Math.cos(q) > 0 ? 1 : -1;
    block(body, x - 3, y, 7, 4);
    block(shine, x - 2, y, 4, 1);
    block(body, x - heading * 5, y - 1 + Math.round(Math.sin(time * 9 + offset) * 0.6), 2, 5);
    block("#1c1010", x + heading * 2, y + 1, 1, 1);
  }
  for (let i = 0; i < 3; i++) {
    const q = (time * 0.35 + i / 3) % 1;
    block("#d9f6f8", a + 12 + i * 13 + Math.sin(q * 9), b + 24 - q * 20, 1, 1);
  }
}
