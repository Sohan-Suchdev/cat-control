import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { ANIMS, type AnimName, PIVOT, blend, draw, poseAt, type Frame } from "../src/rory";
import fixtures from "./fixtures/rory-frames.json";

const hash = (f: Frame) =>
  createHash("sha256")
    .update(JSON.stringify([f.pixels, f.anchor ?? null, f.paw ?? null]))
    .digest("hex")
    .slice(0, 16);

describe("rig output matches the approved artwork", () => {
  it("covers every animation", () => {
    // The slapping walk belongs to the letter swat and was designed after the fixtures.
    const expected = [...Object.keys(fixtures.animations), "slapwalk"];
    expect(Object.keys(ANIMS).sort()).toEqual(expected.sort());
  });

  it.each(Object.entries(fixtures.animations))("%s", (name, expected) => {
    const actual = fixtures.phases.map((t) => hash(draw(poseAt(name as AnimName, t))));
    expect(actual).toEqual(expected);
  });

  it("draws the turning pose", () => {
    expect(hash(draw(PIVOT))).toBe(fixtures.pivot);
  });

  it.each(Object.entries(fixtures.blends))("blends %s", (pair, expected) => {
    const [a, b] = pair.split(">") as [AnimName, AnimName];
    const actual = [0.25, 0.5, 0.75].map((t) =>
      hash(draw(blend(poseAt(a, 0.3), poseAt(b, 0.3), t))),
    );
    expect(actual).toEqual(expected);
  });
});
