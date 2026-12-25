/* Where Rory sits, stored as an offset from the nearest corner so it survives resizing. */
import { HEIGHT, WIDTH } from "../rory/raster";

export type Corner = "tl" | "tr" | "bl" | "br";

export interface Placement {
  corner: Corner;
  dx: number;
  dy: number;
  /** CSS pixels per art pixel. */
  scale: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export const MIN_SCALE = 1;
export const MAX_SCALE = 5;
export const DEFAULT_PLACEMENT: Placement = { corner: "br", dx: 8, dy: 0, scale: 2 };

interface Size {
  clientWidth: number;
  clientHeight: number;
}

/** The visible window without its scrollbars. Pages with no doctype report it on the body. */
export function viewportOf(page: {
  compatMode: string;
  documentElement: Size;
  body: Size | null;
}): Viewport {
  const box = page.compatMode === "BackCompat" && page.body ? page.body : page.documentElement;
  return { width: box.clientWidth, height: box.clientHeight };
}

const within = (v: number, max: number) => Math.max(0, Math.min(v, max));

export function toScreen(p: Placement, view: Viewport, scale = p.scale) {
  const maxX = view.width - WIDTH * scale;
  const maxY = view.height - HEIGHT * scale;
  return {
    x: within(p.corner.endsWith("l") ? p.dx : maxX - p.dx, Math.max(0, maxX)),
    y: within(p.corner.startsWith("t") ? p.dy : maxY - p.dy, Math.max(0, maxY)),
  };
}

export function fromScreen(x: number, y: number, scale: number, view: Viewport): Placement {
  const right = view.width - x - WIDTH * scale;
  const bottom = view.height - y - HEIGHT * scale;
  const vertical = bottom < y ? "b" : "t";
  const horizontal = right < x ? "r" : "l";
  return {
    corner: `${vertical}${horizontal}`,
    dx: Math.max(0, Math.round(horizontal === "l" ? x : right)),
    dy: Math.max(0, Math.round(vertical === "t" ? y : bottom)),
    scale,
  };
}

export const clampScale = (scale: number) => Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));

/** The nearest scale at which each art pixel covers whole device pixels, so she stays crisp. */
export const snapScale = (scale: number, devicePixelRatio: number) =>
  Math.max(1, Math.round(scale * devicePixelRatio)) / devicePixelRatio;

export function parsePlacement(value: unknown): Placement {
  if (typeof value !== "object" || value === null) return DEFAULT_PLACEMENT;
  const { corner, dx, dy, scale } = value as Record<string, unknown>;
  const corners: unknown[] = ["tl", "tr", "bl", "br"];
  if (!corners.includes(corner) || ![dx, dy, scale].every(Number.isFinite))
    return DEFAULT_PLACEMENT;
  return {
    corner: corner as Corner,
    dx: dx as number,
    dy: dy as number,
    scale: clampScale(scale as number),
  };
}
