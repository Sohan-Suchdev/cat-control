/* The canvas she is drawn on. */
import { type Frame, HEIGHT, rgb, WIDTH } from "../rory";
import type { Facing } from "./actor";

/** The part of the frame a drawing actually covers, in art pixels. */
export function opaqueBounds(frame: Frame) {
  const box = { left: WIDTH, top: HEIGHT, right: 0, bottom: 0 };
  frame.pixels.forEach((colour, i) => {
    if (!colour) return;
    const x = i % WIDTH;
    const y = (i - x) / WIDTH;
    box.left = Math.min(box.left, x);
    box.top = Math.min(box.top, y);
    box.right = Math.max(box.right, x + 1);
    box.bottom = Math.max(box.bottom, y + 1);
  });
  return box;
}

export function createSprite() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.style.imageRendering = "pixelated";
  const context = canvas.getContext("2d")!;
  const image = context.createImageData(WIDTH, HEIGHT);
  let drawn: (string | null)[] = [];
  let mirrored = false;

  return {
    canvas,

    resize(scale: number) {
      canvas.style.width = `${WIDTH * scale}px`;
      canvas.style.height = `${HEIGHT * scale}px`;
    },

    /** Returns false, having done nothing, if the picture has not changed. */
    draw(frame: Frame, face: Facing) {
      const flip = face === -1;
      if (flip === mirrored && frame.pixels.every((colour, i) => colour === drawn[i])) return false;
      drawn = frame.pixels;
      mirrored = flip;
      image.data.fill(0);
      frame.pixels.forEach((colour, i) => {
        if (!colour) return;
        const x = i % WIDTH;
        const target = (flip ? i - x + (WIDTH - 1 - x) : i) * 4;
        image.data.set([...rgb(colour), 255], target);
      });
      context.putImageData(image, 0, 0);
      return true;
    },

    /** Whether one of her own pixels is under this screen position. */
    opaqueAt(clientX: number, clientY: number) {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return false;
      const x = Math.floor(((clientX - box.left) / box.width) * WIDTH);
      const y = Math.floor(((clientY - box.top) / box.height) * HEIGHT);
      if (x < 0 || y < 0 || x >= WIDTH || y >= HEIGHT) return false;
      return Boolean(drawn[y * WIDTH + (mirrored ? WIDTH - 1 - x : x)]);
    },
  };
}

export type Sprite = ReturnType<typeof createSprite>;
