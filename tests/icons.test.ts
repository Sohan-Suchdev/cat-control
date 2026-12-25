import { describe, expect, it } from "vitest";
import { iconPixels, png } from "../scripts/icons";

describe("icons", () => {
  it.each([16, 32, 48, 128])("fills a %ipx square with her face", (size) => {
    const rgba = iconPixels(size);
    const covered = rgba.filter((_, i) => i % 4 === 3 && rgba[i] > 0).length;
    expect(rgba).toHaveLength(size * size * 4);
    expect(covered / (size * size)).toBeGreaterThan(0.5);
  });

  it("encodes a PNG", () => {
    expect([...png(16, iconPixels(16)).subarray(1, 4)]).toEqual([...Buffer.from("PNG")]);
  });
});
