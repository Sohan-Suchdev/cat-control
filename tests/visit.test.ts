import { describe, expect, it } from "vitest";
import { GIVE_UP_MS, judge, LOOK_MS, worthSnapshot } from "../src/background/judge";
import { arrival, ARRIVE, ARRIVE_AGAIN } from "../src/shared/dialogue";
import { countSites, displayName, isOn, ownSites, PACKS } from "../src/shared/packs";

const look = { elapsed: LOOK_MS, complete: true, active: true, blocked: true, inSession: true };

describe("judging a blocked tab", () => {
  it("lets the page show for a moment, then takes its picture", () => {
    expect(judge({ ...look, elapsed: LOOK_MS - 1 })).toBe("wait");
    expect(judge(look)).toBe("snapshot");
  });

  it("waits for a slow page, but not for ever", () => {
    expect(judge({ ...look, complete: false })).toBe("wait");
    expect(judge({ ...look, complete: false, elapsed: GIVE_UP_MS })).toBe("snapshot");
  });

  it("never pictures a tab that is not on screen", () => {
    expect(judge({ ...look, active: false })).toBe("room");
    expect(judge({ ...look, active: false, elapsed: 0 })).toBe("room");
  });

  it("leaves alone a tab that moved on, or a session that ended", () => {
    expect(judge({ ...look, blocked: false })).toBe("leave");
    expect(judge({ ...look, inSession: false })).toBe("leave");
  });

  it("goes to the room rather than destroy a blank half-loaded page", () => {
    expect(worthSnapshot(true, 0)).toBe(true);
    expect(worthSnapshot(false, 3)).toBe(false);
    expect(worthSnapshot(false, 50)).toBe(true);
  });
});

describe("arriving", () => {
  it("is surprised twice, then cross", () => {
    expect(ARRIVE).toContain(arrival(1, () => 0.9));
    expect(ARRIVE).toContain(arrival(2, () => 0));
    expect(ARRIVE_AGAIN).toContain(arrival(3, () => 0.5));
  });
});

describe("quick block packs", () => {
  const x = PACKS.Social.find((c) => c.name === "X")!;

  it("is on only when all its domains are", () => {
    expect(isOn(x, ["x.com"])).toBe(false);
    expect(isOn(x, ["x.com", "twitter.com"])).toBe(true);
  });

  it("lists what was typed in by hand separately", () => {
    expect(ownSites(["x.com", "twitter.com", "news.test"])).toEqual(["news.test"]);
    expect(ownSites(["twitter.com"])).toEqual(["twitter.com"]);
  });

  it("counts a site once however many domains it has", () => {
    expect(countSites(["x.com", "twitter.com", "news.test"])).toBe(2);
  });

  it("names known sites properly", () => {
    expect(displayName("youtube.com", "youtube")).toBe("YouTube");
    expect(displayName("news.test", "news")).toBe("News");
  });
});
