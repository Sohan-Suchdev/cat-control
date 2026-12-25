/* The pictured page: a bitmap, plus where the letters and pictures on it are. */
import type { Bit, Bits, Letter } from "../shared/messages";
import { canvas, context } from "./room/pixels";
import type { View } from "./view";

export interface Page {
  image: HTMLCanvasElement;
  letters: Letter[];
  blocks: Bit[];
}

/** Pages with nearly nothing to find, such as a game or a map, are knocked apart in tiles. */
export function fillGaps(letters: Letter[], blocks: Bit[], width: number, height: number) {
  if (letters.length + blocks.length * 8 >= 40) return blocks;
  const across = Math.max(3, Math.round(width / 220));
  const down = Math.max(3, Math.round(height / 170));
  const tiles: Bit[] = [];
  for (let j = 0; j < down; j++)
    for (let i = 0; i < across; i++)
      tiles.push({
        x: ((i + 0.5) * width) / across,
        y: ((j + 0.5) * height) / down,
        w: width / across,
        h: height / down,
      });
  return [...blocks, ...tiles];
}

/** The font of a letter at the block page's zoom. */
const resize = (font: string, by: number) =>
  font.replace(/(\d+(\.\d+)?)px/, (_, size: string) => `${Number(size) * by}px`);

export async function loadPage(snapshot: string, bits: Bits, view: View): Promise<Page> {
  const picture = new Image();
  picture.src = snapshot;
  await picture.decode();
  const image = canvas(view.width * view.dpr, view.height * view.dpr);
  context(image).drawImage(picture, 0, 0, image.width, image.height);

  // The site may have been zoomed differently from this page.
  const by = view.width / bits.width;
  const scaled = <T extends Bit>(b: T): T => ({
    ...b,
    x: b.x * by,
    y: b.y * by,
    w: b.w * by,
    h: b.h * by,
  });
  const letters = bits.letters.map((l) => ({ ...scaled(l), font: resize(l.font, by) }));
  const blocks = fillGaps(letters, bits.blocks.map(scaled), view.width, view.height);
  return { image, letters, blocks };
}
