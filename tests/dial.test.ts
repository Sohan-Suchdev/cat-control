import { describe, expect, it } from "vitest";
import { MAX_MINUTES, MIN_MINUTES, minutesAt, stepMinutes } from "../src/popup/dial";

describe("dial", () => {
  it("reads minutes clockwise from the top, in fives", () => {
    expect(minutesAt(1, 0, 25)).toBe(30); // three o'clock
    expect(minutesAt(0, 1, 55)).toBe(60); // six o'clock
    expect(minutesAt(-1, 0, 85)).toBe(90); // nine o'clock
  });

  it("does not jump from one end to the other when dragged past the top", () => {
    expect(minutesAt(0.05, -1, MAX_MINUTES)).toBe(MAX_MINUTES);
    expect(minutesAt(-0.05, -1, MIN_MINUTES)).toBe(MIN_MINUTES);
  });

  it("steps within its limits", () => {
    expect(stepMinutes(25, 1)).toBe(30);
    expect(stepMinutes(MIN_MINUTES, -1)).toBe(MIN_MINUTES);
    expect(stepMinutes(MAX_MINUTES, 1)).toBe(MAX_MINUTES);
  });

  it("takes over cleanly from a typed length past its end", () => {
    expect(minutesAt(1, 0, 600)).toBe(30);
    expect(stepMinutes(600, 1)).toBe(600);
    expect(stepMinutes(600, -1)).toBe(MAX_MINUTES);
    // A typed minute or two is not raised by stepping down.
    expect(stepMinutes(2, -1)).toBe(2);
  });
});
