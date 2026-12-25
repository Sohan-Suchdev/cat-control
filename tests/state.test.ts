import { describe, expect, it } from "vitest";
import { apply, EMPTY_STATE, MOVES, parseState, type State } from "../src/shared/state";

const MINUTE = 60_000;
const random = () => 0.5;
const step = (state: State, action: Parameters<typeof apply>[1], now = 0) =>
  apply(state, action, now, random).state;
const running = () =>
  step(step(EMPTY_STATE, { type: "addSites", sites: ["youtube.com"] }), {
    type: "start",
    minutes: 25,
  });

describe("sites", () => {
  it("normalises and de-duplicates what is added", () => {
    let state = step(EMPTY_STATE, { type: "addSites", sites: ["https://www.reddit.com/r/all"] });
    state = step(state, { type: "addSites", sites: ["reddit.com"] });
    expect(state.sites).toEqual(["reddit.com"]);
  });

  it("can be added during a session but not removed", () => {
    let state = step(running(), { type: "addSites", sites: ["reddit.com"] });
    state = step(state, { type: "removeSites", sites: ["youtube.com"] });
    expect(state.sites).toEqual(["youtube.com", "reddit.com"]);
    state = step(state, { type: "finish", early: true }, MINUTE);
    expect(step(state, { type: "removeSites", sites: ["youtube.com"] }).sites).toEqual([
      "reddit.com",
    ]);
  });
});

describe("session", () => {
  it("is stored by its end time", () => {
    expect(running().session).toMatchObject({ startedAt: 0, endsAt: 25 * MINUTE });
  });

  it("cannot be restarted or given a silly length", () => {
    const again = step(running(), { type: "start", minutes: 5 }, MINUTE);
    expect(again.session?.endsAt).toBe(25 * MINUTE);
    expect(step(EMPTY_STATE, { type: "start", minutes: -3 }).session).toBeNull();
    expect(step(EMPTY_STATE, { type: "start", minutes: NaN }).session).toBeNull();
  });

  it("lasts from one minute to twelve hours", () => {
    const lasting = (minutes: number) => step(EMPTY_STATE, { type: "start", minutes }).session;
    expect(lasting(1)?.endsAt).toBe(MINUTE);
    expect(lasting(720)?.endsAt).toBe(720 * MINUTE);
    expect(lasting(0.5)).toBeNull();
    expect(lasting(721)).toBeNull();
  });

  it("only finishes by itself once time is up", () => {
    expect(step(running(), { type: "finish", early: false }, MINUTE).session).not.toBeNull();
    const done = step(running(), { type: "finish", early: false }, 99 * MINUTE);
    expect(done.session).toBeNull();
    expect(done.result).toEqual({ minutes: 25, visits: 0, caught: 0, early: false });
  });

  it("counts visits to blocked sites and caught cursors", () => {
    const visit = apply(
      running(),
      { type: "visit", url: "https://m.youtube.com/", counts: true },
      1,
      random,
    );
    expect(visit.visit).toMatchObject({ visits: 1, site: "youtube.com" });
    expect(MOVES).toContain(visit.visit?.move);
    const state = step(visit.state, { type: "caught" });
    const done = step(state, { type: "finish", early: true }, 10 * MINUTE);
    expect(done.result).toEqual({ minutes: 10, visits: 1, caught: 1, early: true });
  });

  it("plays a move for a reload without counting it", () => {
    const action = { type: "visit", url: "https://youtube.com/", counts: false } as const;
    const result = apply(running(), action, 1, random);
    expect(result.visit).toMatchObject({ visits: 0 });
  });

  it("ignores visits to other sites or outside a session", () => {
    const action = { type: "visit", url: "https://example.com/", counts: true } as const;
    expect(apply(running(), action, 1, random).visit).toBeUndefined();
    const late = { type: "visit", url: "https://youtube.com/", counts: true } as const;
    expect(apply(running(), late, 26 * MINUTE, random).visit).toBeUndefined();
  });

  it("plays every move once before repeating, and never the same twice in a row", () => {
    let state = running();
    const played: string[] = [];
    let seed = 0.1;
    for (let i = 0; i < 40; i++) {
      seed = (seed * 9301 + 0.49297) % 1;
      const result = apply(
        state,
        { type: "visit", url: "https://youtube.com", counts: true },
        1,
        () => seed,
      );
      state = result.state;
      played.push(result.visit!.move);
    }
    for (let i = 0; i < 40; i += 4) expect(new Set(played.slice(i, i + 4)).size).toBe(4);
    expect(played.some((move, i) => move === played[i - 1])).toBe(false);
  });
});

describe("hints", () => {
  it("are capped at one a session, however many puzzles are made", () => {
    let state = running();
    for (let i = 0; i < 5; i++) state = step(state, { type: "hint" });
    expect(state.session?.hints).toBe(1);
    expect(step(EMPTY_STATE, { type: "hint" }).session).toBeNull();
  });
});

describe("parseState", () => {
  it("survives anything in storage", () => {
    for (const bad of [undefined, null, 4, "x", { sites: 3, session: {} }])
      expect(parseState(bad)).toEqual(EMPTY_STATE);
    expect(parseState(running())).toEqual(running());
  });
});
