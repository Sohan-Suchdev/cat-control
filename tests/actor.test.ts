import { describe, expect, it } from "vitest";
import { createActor } from "../src/pet/actor";
import { poseAt } from "../src/rory";

const run = (actor: ReturnType<typeof createActor>, secs: number) => {
  for (let t = 0; t < secs; t += 1 / 60) actor.advance(1 / 60);
};

describe("actor", () => {
  it("eases from one animation into the next", () => {
    const actor = createActor("idle");
    actor.pose();
    actor.play("sleep");
    expect(actor.pose().head[1]).toBeCloseTo(poseAt("idle", 0).head[1], 0);
    run(actor, 1);
    expect(actor.pose().eyes).toBe("shut");
    expect(actor.pose().legs).toBe(0);
  });

  it("turns round before facing the other way", () => {
    const actor = createActor("idle");
    actor.look(-1);
    expect(actor.face).toBe(1);
    run(actor, 1);
    expect(actor.face).toBe(-1);
    expect(actor.turning).toBe(false);
  });

  it("moves her legs with the ground she covers", () => {
    const actor = createActor("walk");
    actor.advance(0.5);
    expect(actor.phase).toBe(0);
    actor.advance(0.5, { distance: 12 });
    expect(actor.phase).toBeCloseTo(0.5);
  });

  it("lets the tail lag behind a sudden start", () => {
    const still = createActor("walk").pose().tail[2][0];
    const actor = createActor("walk");
    actor.advance(1 / 60, { vx: 600 });
    actor.advance(1 / 60, { vx: 600 });
    expect(actor.pose().tail[2][0]).not.toBeCloseTo(still);
  });
});
