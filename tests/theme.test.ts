import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isDark, parseTheme } from "../src/shared/theme";

describe("theme", () => {
  it("follows the device unless told otherwise", () => {
    expect(parseTheme(undefined)).toBe("auto");
    expect(parseTheme("purple")).toBe("auto");
    expect(isDark("auto", true)).toBe(true);
    expect(isDark("auto", false)).toBe(false);
    expect(isDark("light", true)).toBe(false);
    expect(isDark("dark", false)).toBe(true);
  });
});

const css = readFileSync("static/theme.css", "utf8");
const tokens = new Map(
  [...css.matchAll(/--([\w-]+):\s*(?:light-dark\((#\w+), (#\w+)\)|(#\w+));/g)].map(
    ([, name, light, dark, both]) => [name, [light ?? both, dark ?? both]],
  ),
);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a: string, b: string) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

describe("text contrast", () => {
  it.each([
    ["ink", "paper"],
    ["ink", "surface"],
    ["ink", "hover"],
    ["muted", "paper"],
    ["error", "paper"],
    ["on-accent", "coral"],
    ["on-accent", "coral-deep"],
    ["on-accent", "teal"],
  ])("%s on %s reads in both themes", (text, ground) => {
    for (const mode of [0, 1])
      expect(contrast(tokens.get(text)![mode], tokens.get(ground)![mode])).toBeGreaterThan(4.5);
  });
});
