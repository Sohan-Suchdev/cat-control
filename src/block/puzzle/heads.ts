/* Pictures of Rory and her friends for the puzzle pieces: her own art, in other coats. */
import { draw, HEIGHT, poseAt, WIDTH } from "../../rory";
import { COLOURS } from "../../rory/coat";
import { canvas, context } from "../room/pixels";

type Coat = Record<string, string[]>;

/* Shadow, base, light and outline for each patch, matching the order in COLOURS. */
const OTHERS: Coat[] = [
  {
    blk: ["#35251d", "#523a2c", "#6e503d", "#1b110d"],
    brn: ["#543a29", "#775540", "#967054", "#2a1a12"],
    org: ["#87592f", "#b07c48", "#cfa06a", "#42280f"],
    crm: ["#b08c69", "#dbb893", "#f3dcbc", "#5b4029"],
    gin: ["#96531f", "#d07c36", "#eba45c", "#4a2611"],
  },
  {
    blk: ["#261a20", "#3d2c30", "#5c4545", "#150d12"],
    brn: ["#a8521f", "#d97c30", "#f4a652", "#5b2913"],
    org: ["#a8521f", "#d97c30", "#f4a652", "#5b2913"],
    crm: ["#c99561", "#efc68f", "#fde6bf", "#6e452b"],
    gin: ["#a8521f", "#d97c30", "#f4a652", "#5b2913"],
  },
];

function recolour(coat: Coat | undefined) {
  const swap = new Map<string, string>();
  for (const [patch, shades] of Object.entries(coat ?? {}))
    COLOURS[patch as keyof typeof COLOURS].forEach((from, i) => swap.set(from, shades[i]));
  return swap;
}

/** A sitting Rory, cropped to `keep`, as a data address for a stylesheet or image. */
function portrait(coat: Coat | undefined, keep: (x: number, y: number) => boolean) {
  const swap = recolour(coat);
  const dots = draw(poseAt("idle", 0.1)).pixels.flatMap((colour, i) => {
    const x = i % WIDTH;
    const y = (i - x) / WIDTH;
    return colour && keep(x, y) ? [{ x, y, colour: swap.get(colour) ?? colour }] : [];
  });
  const left = Math.min(...dots.map((d) => d.x));
  const top = Math.min(...dots.map((d) => d.y));
  const image = canvas(
    Math.max(...dots.map((d) => d.x)) - left + 1,
    Math.max(...dots.map((d) => d.y)) - top + 1,
  );
  const c = context(image);
  for (const d of dots) {
    c.fillStyle = d.colour;
    c.fillRect(d.x - left, d.y - top, 1, 1);
  }
  return image.toDataURL();
}

/** Just the face, leaving out the body showing either side of the chin. */
const face = (x: number, y: number) =>
  x >= 31 && x < 68 && y >= 14 && y < 48 && !(y > 42 && (x < 37 || x > 61));

export const heads = () => [undefined, ...OTHERS].map((coat) => portrait(coat, face));
export const sitter = () => portrait(undefined, (_x, y) => y < HEIGHT);
