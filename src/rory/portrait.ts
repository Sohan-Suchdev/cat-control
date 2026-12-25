/* Just her face, for icons. */
import { drawHead } from "./face";
import { pose } from "./pose";
import { createFrame, outline, type Frame } from "./raster";

export function drawPortrait(): Frame {
  const frame = createFrame();
  drawHead(frame, pose({}));
  outline(frame);
  return frame;
}
