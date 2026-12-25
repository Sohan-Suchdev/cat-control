/* Head, ears, eyes and mouth. */
import { wearing } from "./cats";
import { clamp, mix, type Point } from "./math";
import { paint, setPixel, type Frame } from "./raster";
import type { Eyes, Pose } from "./pose";

type EyeArt = readonly string[];

const EYES: Record<Exclude<Eyes, "angry"> | "angryL" | "angryR", EyeArt> = {
  open: [".....", ".kkk.", "gWWeg", "gWeeg", "geeeG", ".GGG."],
  slit: [".....", "kkkkk", "ggegg", "ggegg", "GgegG", ".GGG."],
  big: [".kkk.", "gWWeg", "gWWeg", "geeeg", "geeeG", "GeewG", ".GGG."],
  half: [".....", ".....", "kkkkk", "geeeg", "GeewG", ".GGG."],
  shut: [".....", ".....", ".....", "l...l", ".lll.", "....."],
  happy: [".....", ".....", ".lll.", "l...l", ".....", "....."],
  angryL: [".....", "kk...", "gkkk.", "gWekk", "GeeeG", ".GGG."],
  angryR: [".....", "...kk", ".kkkg", "kkeWg", "GeeeG", ".GGG."],
};

/** Eye art letters in the chosen cat's colours; `l` (the lid line) takes a fur colour instead. */
export function ink(): Record<string, string> {
  const [g, G, w] = wearing().eyes;
  return { k: "#0d0807", e: "#150e10", W: "#ffffff", g, G, w };
}

type Triangle = [Point, Point, Point];

const inTriangle = (t: Triangle) => {
  const edges = [
    [0, 1],
    [1, 2],
    [2, 0],
  ].map(([a, b]) => [t[b][0], t[b][1], t[a][0] - t[b][0], t[a][1] - t[b][1]]);
  return (x: number, y: number) => {
    let negative = false;
    let positive = false;
    for (const [bx, by, dx, dy] of edges) {
      const v = (x - bx) * dy - dx * (y - by);
      if (v < 0) negative = true;
      if (v > 0) positive = true;
    }
    return !(negative && positive);
  };
};

/** The pink part of an ear: the triangle shrunk towards its middle. */
const inner = (t: Triangle): Triangle => {
  const middle = [0, 1].map((d) => (t[0][d] + t[1][d] + t[2][d]) / 3);
  return t.map((q) => [mix(middle[0], q[0], 0.52), mix(middle[1], q[1], 0.52) + 0.4]) as Triangle;
};

export function drawHead(f: Frame, p: Pose) {
  const { coat, colours } = wearing();
  const inks = ink();
  const [hx, hy] = p.head;
  const c = Math.cos(p.rot);
  const s = Math.sin(p.rot);
  const e = clamp(p.ears, 0, 1);
  /** Head coordinates to frame coordinates. */
  const toFrame = (x: number, y: number): Point => [hx + x * c - y * s, hy + x * s + y * c];

  const leftEar: Triangle = [
    [-10.2, -2.6],
    [mix(-8.8, -17, e), mix(-14.6, -4.5, e)],
    [-2.4, -8],
  ];
  const rightEar: Triangle = [
    [2.8, -8],
    [mix(9, 17, e), mix(-14.6, -4.5, e)],
    [10.2, -2.6],
  ];
  const inLeft = inTriangle(leftEar);
  const inRight = inTriangle(rightEar);
  const inLeftPink = inTriangle(inner(leftEar));
  const inRightPink = inTriangle(inner(rightEar));

  paint(f, {
    box: [hx - 19, hy - 19, hx + 19, hy + 19],
    sample(x, y) {
      const X = x - hx;
      const Y = y - hy;
      const u = X * c + Y * s;
      const v = -X * s + Y * c;
      const skull = Math.abs(u / (11.6 + v * 0.1)) ** 2.05 + Math.abs(v / 9.2) ** 2.05;
      if (skull <= 1) return { mat: coat.head(u, v), nx: u / 14, ny: v / 10.5 };
      if (inLeft(u, v)) return { mat: inLeftPink(u, v) ? "pnk" : coat.ears[0], nx: -0.2, ny: -0.1 };
      if (inRight(u, v))
        return { mat: inRightPink(u, v) ? "pnk" : coat.ears[1], nx: 0.2, ny: -0.1 };
      return null;
    },
  });

  const stampEye = (art: EyeArt, x: number, y: number) => {
    const [X, Y] = toFrame(x, y).map(Math.round);
    const extraRows = art.length - 6;
    art.forEach((row, j) =>
      [...row].forEach((letter, i) => {
        if (letter === ".") return;
        const colour = letter === "l" ? colours.crm[1] : inks[letter];
        setPixel(f, X + i - 2, Y + j - 3 - extraRows, colour, "blk");
      }),
    );
  };
  const [left, right] = p.eyes === "angry" ? (["angryL", "angryR"] as const) : [p.eyes, p.eyes];
  stampEye(EYES[left], -4.6, 1.2);
  stampEye(EYES[right], 6, 1.2);

  const [nx, ny] = toFrame(0.6, 4.1).map(Math.round);
  const nose = "#c4706c";
  setPixel(f, nx, ny, nose, "pnk");
  setPixel(f, nx + 1, ny, nose, "pnk");
  if (p.mouth === "open") {
    for (let i = -1; i < 3; i++)
      for (let j = 2; j < 5; j++) {
        if (j === 4 && (i === -1 || i === 2)) continue;
        const tongue = j === 4 || (j === 3 && i > -1 && i < 2);
        setPixel(f, nx + i, ny + j, tongue ? "#e08a88" : "#3d1518", "crm");
      }
  } else if (p.mouth === "lick") {
    const tongue: Point[] = [
      [0, 1],
      [1, 1],
      [0, 2],
      [1, 2],
      [1, 3],
      [2, 3],
    ];
    for (const [a, b] of tongue)
      setPixel(f, nx + a, ny + b, b === 3 ? "#f0a5a0" : "#dd7f7d", "pnk");
  } else {
    const down = p.mouth === "frown";
    const mouth: Point[] = [
      [0, down ? 1 : 2],
      [1, down ? 1 : 2],
      [-1, down ? 2 : 1],
      [2, down ? 2 : 1],
    ];
    for (const [a, b] of mouth) setPixel(f, nx + a, ny + b, colours.crm[3], "crm");
  }
  f.anchor = { x: nx + 2, y: ny + 2 };
}
