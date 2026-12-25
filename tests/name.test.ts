import { describe, expect, it } from "vitest";
import { parseName } from "../src/shared/name";

describe("her name", () => {
  it("is Rory until told otherwise", () => {
    for (const nothing of [undefined, "", "   ", 7]) expect(parseName(nothing)).toBe("Rory");
  });

  it("is tidied and kept short", () => {
    expect(parseName("  Sir   Purrs  ")).toBe("Sir Purrs");
    expect(parseName("abcdefghijklmnopqrstuvwxyz")).toBe("abcdefghijklmnopqrst");
  });

  it("does not cut a character in half", () => {
    expect(parseName("abcdefghijklmnopqrs🐈x")).toBe("abcdefghijklmnopqrs🐈");
  });
});
