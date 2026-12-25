/* The window measured in the units the room and Rory are drawn in. */
import { clamp } from "../rory/math";

export interface View {
  width: number;
  height: number;
  dpr: number;
  /** Screen pixels to one chunky pixel of the room, and Rory's size when she sits in it. */
  unit: number;
  /** Her size while she is wrecking a page. */
  big: number;
  /** The room in chunky pixels, where its floor starts and the line she stands on. */
  roomWidth: number;
  roomHeight: number;
  floorY: number;
  groundY: number;
}

export function measure(): View {
  const width = innerWidth;
  const height = innerHeight;
  const unit = clamp(Math.round(Math.min(width / 480, height / 235)), 2, 6);
  const big = clamp(Math.round(Math.min(width / 230, height / 135)), 2, 7);
  const roomWidth = Math.ceil(width / unit);
  const roomHeight = Math.ceil(height / unit);
  const floorY = roomHeight - Math.round(clamp(roomHeight * 0.27, 56, 84));
  const groundY = floorY + Math.round((roomHeight - floorY) * 0.33);
  const dpr = Math.min(2, devicePixelRatio || 1);
  return { width, height, dpr, unit, big, roomWidth, roomHeight, floorY, groundY };
}

/** Where her pillow is, in room pixels. */
export const pillowX = (view: View) => view.roomWidth - (view.roomWidth >= 290 ? 76 : 58);

/** Her spot on the pillow, in screen pixels. */
export const pillow = (view: View) => ({
  x: pillowX(view) * view.unit,
  y: (view.groundY + 2) * view.unit,
});
