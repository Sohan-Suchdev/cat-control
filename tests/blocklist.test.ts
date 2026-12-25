import { describe, expect, it } from "vitest";
import { blockedSite, normaliseSite, siteName } from "../src/shared/blocklist";

describe("normaliseSite", () => {
  it.each([
    ["youtube.com", "youtube.com"],
    ["  https://www.YouTube.com/watch?v=1 ", "youtube.com"],
    ["news.ycombinator.com/", "news.ycombinator.com"],
    ["localhost:3000", "localhost"],
    ["example", "example.com"],
  ])("reads %s as %s", (input, expected) => {
    expect(normaliseSite(input)).toBe(expected);
  });

  it.each(["", "not a site", "192.168.0.1", "site.c", "chrome://extensions", "file:///tmp/x"])(
    "rejects %j",
    (input) => expect(normaliseSite(input)).toBeUndefined(),
  );
});

describe("blockedSite", () => {
  const sites = ["youtube.com", "x.com"];

  it("matches the domain and its subdomains", () => {
    expect(blockedSite("https://youtube.com/", sites)).toBe("youtube.com");
    expect(blockedSite("http://m.youtube.com./feed", sites)).toBe("youtube.com");
  });

  it("leaves lookalikes alone", () => {
    for (const url of [
      "https://notyoutube.com/",
      "https://youtube.com.evil.test/",
      "https://example.com/?q=youtube.com",
      "https://box.com/",
      "chrome://newtab",
      "not a url",
    ])
      expect(blockedSite(url, sites)).toBeUndefined();
  });
});

describe("siteName", () => {
  it.each([
    ["youtube.com", "youtube"],
    ["news.ycombinator.com", "ycombinator"],
    ["bbc.co.uk", "bbc"],
    ["localhost", "localhost"],
  ])("calls %s %s", (domain, name) => expect(siteName(domain)).toBe(name));
});
