import { describe, expect, it } from "vitest";
import { type FieldTraits, findMention, isSearchField } from "../src/content/search";

const field = (traits: Partial<FieldTraits>): FieldTraits => ({
  tag: "input",
  type: "text",
  role: "",
  name: "",
  hints: "",
  autocomplete: "",
  ...traits,
});

describe("isSearchField", () => {
  it.each([
    { type: "search" },
    { name: "q" },
    { name: "search_query" },
    { role: "searchbox" },
    { hints: "Search Wikipedia" },
    { tag: "textarea", type: "textarea", name: "q", role: "combobox" },
  ])("watches %j", (traits) => expect(isSearchField(field(traits))).toBe(true));

  it.each([
    {},
    { type: "password", name: "q" },
    { type: "email", hints: "search by email" },
    { hints: "Search users by email address" },
    { name: "q", autocomplete: "cc-number" },
    { hints: "card number search" },
    { tag: "textarea", type: "textarea", hints: "search" },
    { tag: "div", role: "searchbox" },
  ])("leaves %j alone", (traits) => expect(isSearchField(field(traits))).toBe(false));
});

describe("findMention", () => {
  const sites = ["youtube.com", "x.com", "bbc.co.uk"];
  const cut = (value: string) => {
    const hit = findMention(value, sites);
    return hit && value.slice(0, hit.start) + value.slice(hit.end);
  };

  it("finds a blocked site by name or address", () => {
    expect(cut("YouTube")).toBe("");
    expect(cut("watch youtube.com now")).toBe("watch  now");
    expect(cut("bbc weather")).toBe(" weather");
    expect(cut("x.com")).toBe("");
  });

  it("ignores other words, and names too short to be sure of", () => {
    for (const value of ["youtu", "youtubers", "myyoutube", "x", "the x factor"])
      expect(findMention(value, sites)).toBeUndefined();
  });
});

describe("findMention with a blocked subdomain", () => {
  it("leaves the parent's name alone", () => {
    expect(findMention("google maps", ["mail.google.com"])).toBeUndefined();
    expect(findMention("open mail.google.com", ["mail.google.com"])?.site).toBe("mail.google.com");
  });
});
