import { describe, expect, it } from "vitest";
import {
  DEFAULT_PLACEMENT,
  fromScreen,
  parsePlacement,
  snapScale,
  toScreen,
  viewportOf,
} from "../src/shared/position";

const view = { width: 1000, height: 800 };

describe("placement", () => {
  it("measures from the nearest corner", () => {
    expect(fromScreen(20, 30, 1, view)).toEqual({ corner: "tl", dx: 20, dy: 30, scale: 1 });
    expect(fromScreen(892, 700, 1, view)).toEqual({ corner: "br", dx: 20, dy: 32, scale: 1 });
  });

  it("stays by its corner when the window is resized", () => {
    const placement = fromScreen(892, 700, 1, view);
    expect(toScreen(placement, { width: 600, height: 500 })).toEqual({ x: 492, y: 400 });
  });

  it("is kept inside a window too small for the offset", () => {
    const placement = { corner: "br" as const, dx: 900, dy: 700, scale: 1 };
    expect(toScreen(placement, { width: 300, height: 200 })).toEqual({ x: 0, y: 0 });
  });

  it("falls back to the default on anything malformed", () => {
    for (const bad of [null, 3, {}, { corner: "zz", dx: 1, dy: 1, scale: 2 }, { corner: "tl" }])
      expect(parsePlacement(bad)).toEqual(DEFAULT_PLACEMENT);
    expect(parsePlacement({ corner: "tl", dx: 1, dy: 2, scale: 99 }).scale).toBe(5);
  });
});

describe("snapScale", () => {
  it("keeps one art pixel a whole number of device pixels", () => {
    expect(snapScale(2, 1.25) * 1.25).toBe(3);
    expect(snapScale(2, 1)).toBe(2);
    expect(snapScale(0.1, 1)).toBe(1);
  });
});

describe("viewportOf", () => {
  const root = { clientWidth: 800, clientHeight: 5000 };
  const body = { clientWidth: 800, clientHeight: 600 };

  it("measures the window from the root element on modern pages", () => {
    const page = { compatMode: "CSS1Compat", documentElement: body, body: root };
    expect(viewportOf(page)).toEqual({ width: 800, height: 600 });
  });

  it("uses the body on old-style pages, where the root is as tall as the content", () => {
    const page = { compatMode: "BackCompat", documentElement: root, body };
    expect(viewportOf(page)).toEqual({ width: 800, height: 600 });
  });
});
