import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { type AnimName, draw, poseAt } from "../src/rory";
import { drawBust } from "../src/rory/bust";
import { CAT_IDS, CATS, parseCat, setCat } from "../src/rory/cats";
import fixtures from "./fixtures/cat-frames.json";

const hash = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 16);

afterEach(() => setCat("tortoiseshell"));

describe("cats", () => {
  it("offers the seven, with the tortoiseshell first", () => {
    expect(CAT_IDS).toEqual(Object.keys(fixtures));
    expect(CAT_IDS[0]).toBe("tortoiseshell");
    expect(CATS.siamese.label).toBe("Siamese");
  });

  it("falls back to the tortoiseshell for anything unknown", () => {
    expect(parseCat("ginger")).toBe("ginger");
    for (const junk of [undefined, 3, "dog", "toString"])
      expect(parseCat(junk)).toBe("tortoiseshell");
  });

  it.each(Object.entries(fixtures))("draws the %s coat as approved", (id, expected) => {
    setCat(parseCat(id));
    const animations = Object.keys(expected.animations).map((name) => [
      name,
      hash(
        [0, 0.25, 0.5, 0.75, 1].map((t) => {
          const f = draw(poseAt(name as AnimName, t));
          return [f.pixels, f.anchor ?? null, f.paw ?? null];
        }),
      ),
    ]);
    expect(Object.fromEntries(animations)).toEqual(expected.animations);
    expect(hash(drawBust().pixels)).toBe(expected.bust);
  });
});
