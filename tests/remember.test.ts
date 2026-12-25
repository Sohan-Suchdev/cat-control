import { describe, expect, it } from "vitest";
import type { History } from "../src/shared/history";
import { memories, quietMemory, recall } from "../src/shared/remember";

const MINUTE = 60_000;
const at = (date: number, hour = 12, minute = 0) => new Date(2026, 2, date, hour, minute).getTime();
const day = (visits: Record<string, number> = {}, finished = 0, gaveUp?: number) => ({
  minutes: 0,
  finished,
  early: gaveUp === undefined ? 0 : 1,
  caught: 0,
  visits,
  ...(gaveUp === undefined ? {} : { gaveUp }),
});
const facts = (history: History, over: { visits?: number; started?: number } = {}) => ({
  history,
  session: { startedAt: over.started ?? at(10), visits: over.visits ?? 2 },
  site: "youtube.com",
  now: at(10, 12, 10),
});

describe("what she remembers", () => {
  it("says nothing it cannot back up", () => {
    expect(memories(facts({}))).toEqual([]);
  });

  it("counts today's visits to the site, in words up to twelve", () => {
    const times = (n: number) => memories(facts({ "2026-03-10": day({ "youtube.com": n }) }));
    expect(times(2)).not.toContain("that's two times today.");
    expect(times(3)).toContain("that's three times today.");
    expect(times(13)).toContain("that's 13 times today.");
  });

  it("names the site only when it is today's worst", () => {
    const history = { "2026-03-10": day({ "youtube.com": 2, "reddit.com": 5 }) };
    expect(memories(facts(history))).toEqual([]);
    expect(memories(facts({ "2026-03-10": day({ "youtube.com": 2 }) }))).toContain(
      "YouTube. again. of course.",
    );
  });

  it("notices a good run broken, only on the first visit after twenty minutes", () => {
    const line = "you were doing so well.";
    expect(memories(facts({}, { visits: 1, started: at(10, 11, 45) }))).toContain(line);
    expect(memories(facts({}, { visits: 1, started: at(10, 12) }))).not.toContain(line);
    expect(memories(facts({}, { visits: 2, started: at(10, 11) }))).not.toContain(line);
  });

  it("mentions a streak of three or more, and yesterday's giving up", () => {
    const history = {
      "2026-03-07": day({}, 1),
      "2026-03-08": day({}, 1),
      "2026-03-09": day({}, 1),
    };
    expect(memories(facts(history))).toEqual(["three days in a row. don't ruin it."]);
    expect(memories(facts({ "2026-03-09": day({}, 0, 12) }))).toEqual([
      "yesterday you lasted 12 minutes.",
    ]);
  });

  it("does not bring up giving up when yesterday also went well, or lasted no time", () => {
    expect(memories(facts({ "2026-03-09": day({}, 1, 12) }))).toEqual([]);
    expect(memories(facts({ "2026-03-09": day({}, 0, 0) }))).toEqual([]);
  });

  it("speaks only now and then, and never the same line twice running", () => {
    const lines = ["a", "b"];
    expect(recall(lines, undefined, () => 0.9)).toBeUndefined();
    expect(recall(lines, "a", () => 0)).toBe("b");
    expect(recall(["a"], "a", () => 0)).toBeUndefined();
    expect(recall([], "a", () => 0)).toBeUndefined();
  });

  it("finds a clean day suspicious, half an hour into a session", () => {
    const quiet = (history: History, minutes: number, inSession = true, visits = 0) =>
      quietMemory(
        history,
        inSession ? { startedAt: at(10, 12), visits } : null,
        at(10, 12) + minutes * MINUTE,
      );
    expect(quiet({}, 31)).toBe("not one visit today. suspicious.");
    expect(quiet({}, 29)).toBeUndefined();
    expect(quiet({}, 31, false)).toBeUndefined();
    expect(quiet({ "2026-03-10": day({ "youtube.com": 1 }) }, 31)).toBeUndefined();
    expect(quiet({}, 31, true, 1)).toBeUndefined();
  });
});
