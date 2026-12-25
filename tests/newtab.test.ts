import { describe, expect, it } from "vitest";
import { asAddress } from "../src/newtab/address";
import { typedLength } from "../src/shared/text";
import { parseDuration } from "../src/shared/duration";

describe("the new tab box", () => {
  it.each([
    ["youtube.com", "https://youtube.com/"],
    [" en.wikipedia.org/wiki/Cat ", "https://en.wikipedia.org/wiki/Cat"],
    ["http://example.com/a b", "http://example.com/a%20b"],
    ["https://example.com", "https://example.com/"],
    ["localhost:3000", "http://localhost:3000/"],
    ["192.168.0.1", "http://192.168.0.1/"],
    ["9gag.com", "https://9gag.com/"],
    ["localhost.example.com", "https://localhost.example.com/"],
  ])("opens %s", (text, url) => {
    expect(asAddress(text)).toBe(url);
  });

  it.each([
    "",
    "cats",
    "what is 2.5",
    "node.js",
    "3.14",
    "me@example.com",
    "javascript:alert(1)",
    "file:///etc",
  ])("searches for %j", (text) => expect(asAddress(text)).toBeNull());
});

describe("a length put back in its box", () => {
  it("can be read again", () => {
    expect(typedLength(25)).toBe("25");
    expect(typedLength(90)).toBe("1:30");
    for (const minutes of [1, 59, 60, 61, 719, 720])
      expect(parseDuration(typedLength(minutes))).toBe(minutes);
  });
});
