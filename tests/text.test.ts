import { describe, expect, it } from "vitest";
import { longTime } from "../src/shared/text";

describe("longTime", () => {
  it("names minutes under an hour", () => {
    expect(longTime(0)).toBe("0 min");
    expect(longTime(45)).toBe("45 min");
  });
  it("names hours, with any minutes left over", () => {
    expect(longTime(120)).toBe("2 h");
    expect(longTime(530)).toBe("8 h 50 min");
  });
});
