/* Still pictures of her in any coat, for the puzzle pieces and the cat picker. */
import { draw, poseAt, WIDTH } from "../rory";
import { type CatId, chosenCat, setCat } from "../rory/cats";

type Keep = (x: number, y: number) => boolean;

/** Just the face, leaving out the body showing either side of the chin. */
export const FACE: Keep = (x, y) =>
  x >= 31 && x < 68 && y >= 14 && y < 48 && !(y > 42 && (x < 37 || x > 61));

export const WHOLE: Keep = () => true;

/** A sitting cat on a canvas of her own, cropped to `keep`. */
export function catPicture(id: CatId, keep: Keep) {
  const before = chosenCat();
  setCat(id);
  const { pixels } = draw(poseAt("idle", 0.1));
  setCat(before);
  const dots = pixels.flatMap((colour, i) => {
    const x = i % WIDTH;
    const y = (i - x) / WIDTH;
    return colour && keep(x, y) ? [{ x, y, colour }] : [];
  });
  const left = Math.min(...dots.map((d) => d.x));
  const top = Math.min(...dots.map((d) => d.y));
  const image = document.createElement("canvas");
  image.width = Math.max(...dots.map((d) => d.x)) - left + 1;
  image.height = Math.max(...dots.map((d) => d.y)) - top + 1;
  const c = image.getContext("2d")!;
  for (const d of dots) {
    c.fillStyle = d.colour;
    c.fillRect(d.x - left, d.y - top, 1, 1);
  }
  return image;
}
