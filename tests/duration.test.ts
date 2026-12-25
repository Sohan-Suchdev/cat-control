import { describe, expect, it } from "vitest";
import { MAX_SESSION, parseDuration } from "../src/shared/duration";
import { countdown, describeResult, showLength } from "../src/shared/text";

describe("typed lengths", () => {
  it.each([
    ["90", 90],
    ["90m", 90],
    ["1h 30m", 90],
    ["1h30", 90],
    ["1:30", 90],
    ["2.5h", 150],
    [" 45 min ", 45],
    ["2 hours", 120],
    ["1 hr 5 mins", 65],
    ["0:05", 5],
    ["1", 1],
    ["12h", MAX_SESSION],
  ])("reads %s", (text, minutes) => {
    expect(parseDuration(text)).toBe(minutes);
  });

  it.each(["", "  ", "soon", "0", "0m", "-5", "12h 1m", "721", "1:75", "1h 2h", "m", "1..5h"])(
    "refuses %j",
    (text) => expect(parseDuration(text)).toBeNull(),
  );
});

describe("long times", () => {
  it("counts down in hours once there are any", () => {
    expect(countdown(59 * 60_000 + 59_000)).toBe("59:59");
    expect(countdown(3_600_000)).toBe("1:00:00");
    expect(countdown(12 * 3_600_000 - 1000)).toBe("11:59:59");
  });

  it("shows lengths and finish stats the same way", () => {
    expect(showLength(25)).toBe("25 min");
    expect(showLength(150)).toBe("2:30:00");
    expect(describeResult({ minutes: 90, visits: 2, caught: 1, early: false })).toBe(
      "Focused: 1:30:00 · Blocked visits: 2 · Cursor caught: 1",
    );
  });
});
