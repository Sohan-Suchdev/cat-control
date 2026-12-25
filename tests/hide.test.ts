import { describe, expect, it } from "vitest";
import { activeCss, parseHide, shortsAsWatch, SITES } from "../src/hide/rules";

const on = (...ids: string[]) => ({ on: ids, always: true });
const css = (url: string, ids: string[]) => activeCss(url, on(...ids), false);
const ALL = SITES.flatMap((s) => s.switches.map((w) => w.id));

describe("hiding the distracting parts", () => {
  it("starts with everything off, during sessions", () => {
    expect(parseHide(undefined)).toEqual({ on: [], always: false });
    expect(parseHide({ on: ["youtube-shorts", "nonsense", 4], always: "yes" })).toEqual({
      on: ["youtube-shorts"],
      always: false,
    });
  });

  it("waits for a session unless set to always", () => {
    const settings = { on: ["youtube-comments"], always: false };
    expect(activeCss("https://www.youtube.com/watch?v=a", settings, false)).toBe("");
    expect(activeCss("https://www.youtube.com/watch?v=a", settings, true)).toContain(
      "ytd-comments",
    );
  });

  it("only touches the site a switch belongs to", () => {
    expect(css("https://www.youtube.com/", ["youtube-home"])).toContain("display: none");
    expect(css("https://example.com/youtube.com", ["youtube-home"])).toBe("");
    expect(css("https://notyoutube.com/", ["youtube-home"])).toBe("");
    expect(css("https://old.reddit.com/", ["reddit-feed"])).not.toBe("");
  });

  it("leaves subreddits and posts alone", () => {
    for (const feed of ["/", "/best/", "/r/popular/", "/r/all", "/?feed=home"])
      expect(css(`https://www.reddit.com${feed}`, ["reddit-feed"])).not.toBe("");
    for (const other of ["/r/cats/", "/r/cats/comments/1/x/", "/user/someone", "/r/popularcats"])
      expect(css(`https://www.reddit.com${other}`, ["reddit-feed"])).toBe("");
  });

  it("empties Explore and the Reels feed but not a single reel", () => {
    const main = (url: string, id: string) => css(url, [id]).includes("main > *");
    expect(main("https://www.instagram.com/explore/", "instagram-explore")).toBe(true);
    expect(main("https://www.instagram.com/reels/abc/", "instagram-reels")).toBe(true);
    expect(main("https://www.instagram.com/reel/abc/", "instagram-reels")).toBe(false);
    expect(main("https://www.instagram.com/someone/", "instagram-explore")).toBe(false);
  });

  it("never hides a whole page, and keeps one bad selector from spoiling the rest", () => {
    for (const site of SITES)
      for (const part of site.switches.flatMap((w) => w.parts))
        for (const selector of part.hide)
          expect(selector).not.toMatch(/^(html|body|\*|ytd-app|#content|#react-root|main)$/);
    const rules = css("https://www.youtube.com/", ALL).trim().split("\n");
    expect(rules.length).toBeGreaterThan(10);
    for (const rule of rules) expect(rule).not.toMatch(/,(?![^(]*\)).*\{ display: none/);
  });

  it("opens a short as an ordinary video", () => {
    expect(shortsAsWatch("https://www.youtube.com/shorts/aB_-9?feature=share")).toBe(
      "https://www.youtube.com/watch?v=aB_-9",
    );
    expect(shortsAsWatch("https://www.youtube.com/watch?v=a")).toBeNull();
    expect(shortsAsWatch("https://example.com/shorts/a")).toBeNull();
  });
});
