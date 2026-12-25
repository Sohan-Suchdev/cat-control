import { describe, expect, it } from "vitest";
import {
  dayKey,
  type History,
  parseHistory,
  record,
  streaks,
  topSites,
  totals,
  week,
} from "../src/shared/history";
import { EMPTY_STATE, type State } from "../src/shared/state";

const MINUTE = 60_000;
/** A time in March 2026, local, so the tests hold in any time zone. */
const at = (date: number, hour = 12, minute = 0) => new Date(2026, 2, date, hour, minute).getTime();

const running = (startedAt: number, endsAt: number): State => ({
  ...EMPTY_STATE,
  session: { startedAt, endsAt, visits: 0, caught: 0, hints: 0 },
});

/** A session from start to end, given up if it ends before its time. */
const session = (history: History, start: number, end: number, early = false) =>
  record(
    history,
    { type: "finish", early },
    running(start, early ? end + 60 * MINUTE : end),
    undefined,
    end,
  );

describe("recording", () => {
  it("files a finished session under its day", () => {
    const history = session({}, at(2, 9), at(2, 9, 25));
    expect(history["2026-03-02"]).toMatchObject({ minutes: 25, finished: 1, early: 0 });
  });

  it("splits a session across midnight between the two days", () => {
    const history = session({}, at(2, 23, 40), at(3, 0, 30));
    expect(history["2026-03-02"]).toMatchObject({ minutes: 20, finished: 0 });
    expect(history["2026-03-03"]).toMatchObject({ minutes: 30, finished: 1 });
  });

  it("never counts more than the session was, even when noticed days later", () => {
    const history = record(
      {},
      { type: "finish", early: false },
      running(at(2, 9), at(2, 10)),
      undefined,
      at(9),
    );
    expect(history).toEqual({ "2026-03-02": expect.objectContaining({ minutes: 60 }) });
  });

  it("gives nothing, not less than nothing, if the clock was put back", () => {
    const history = session({}, at(2, 9), at(2, 8), true);
    expect(history["2026-03-02"]).toMatchObject({ minutes: 0, early: 1, gaveUp: 0 });
  });

  it("notes how long she was given before giving up", () => {
    const history = session({}, at(2, 9), at(2, 9, 7), true);
    expect(history["2026-03-02"]).toMatchObject({ early: 1, finished: 0, gaveUp: 7 });
  });

  it("counts visits by site and caught cursors, but not reloads", () => {
    const state = running(at(2), at(2, 13));
    const visit = { move: "grab" as const, site: "youtube.com", visits: 1 };
    const seen = (history: History, counts: boolean) =>
      record(history, { type: "visit", url: "x", counts }, state, visit, at(2));
    let history = seen(seen(seen({}, true), true), false);
    history = record(history, { type: "caught" }, state, undefined, at(2));
    expect(history["2026-03-02"]).toMatchObject({ visits: { "youtube.com": 2 }, caught: 1 });
  });

  it("keeps about a year of days", () => {
    let history: History = {};
    for (let i = 0; i < 400; i++) history = session(history, at(1 + i, 9), at(1 + i, 10));
    const days = Object.keys(history).sort();
    expect(days).toHaveLength(366);
    expect(days.at(-1)).toBe(dayKey(at(400)));
  });
});

describe("age", () => {
  it("drops days over a year old, however few there are", () => {
    const old = session({}, at(1, 9), at(1, 10));
    const history = session(old, at(400, 9), at(400, 10));
    expect(Object.keys(history)).toEqual([dayKey(at(400))]);
  });
});

describe("streaks", () => {
  const days = (...dates: number[]) =>
    dates.reduce<History>((history, d) => session(history, at(d, 9), at(d, 10)), {});

  it("counts days in a row with a session seen through", () => {
    expect(streaks(days(1, 2, 3, 3), at(3, 23))).toEqual({ current: 3, best: 3 });
  });

  it("holds through today until the day is over, then breaks", () => {
    expect(streaks(days(1, 2), at(3)).current).toBe(2);
    expect(streaks(days(1, 2), at(4))).toEqual({ current: 0, best: 2 });
  });

  it("ignores sessions given up early", () => {
    expect(streaks(session({}, at(1, 9), at(1, 10), true), at(1))).toEqual({
      current: 0,
      best: 0,
    });
  });

  it("works across a month end and a clock change", () => {
    expect(streaks(days(27, 28, 29, 30, 31, 32), at(32)).current).toBe(6);
  });
});

describe("summaries", () => {
  const history: History = {
    "2026-03-01": {
      minutes: 30,
      finished: 1,
      early: 0,
      caught: 1,
      visits: { "a.com": 1, "b.com": 4 },
    },
    "2026-03-07": { minutes: 20, finished: 0, early: 1, caught: 0, visits: { "a.com": 2 } },
  };

  it("lists the last seven days, today last", () => {
    expect(week(history, at(7)).map((d) => d.minutes)).toEqual([30, 0, 0, 0, 0, 0, 20]);
  });

  it("ranks the tempting sites and adds everything up", () => {
    expect(topSites(history, 1)).toEqual([["b.com", 4]]);
    expect(totals(history)).toEqual({
      minutes: 50,
      finished: 1,
      early: 1,
      caught: 1,
      visits: 7,
    });
  });

  it("survives anything in storage", () => {
    expect(parseHistory(undefined)).toEqual({});
    expect(parseHistory([1])).toEqual({});
    expect(parseHistory({ nonsense: {}, "2026-03-01": 4 })).toEqual({});
    expect(parseHistory({ "2026-03-01": { minutes: "x", visits: { "a.com": "y" } } })).toEqual({
      "2026-03-01": { minutes: 0, finished: 0, early: 0, caught: 0, visits: {} },
    });
  });
});
