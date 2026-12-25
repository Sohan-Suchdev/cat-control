import { describe, expect, it } from "vitest";
import { createChase, type ChaseEvent } from "../src/block/chase";
import { createActor } from "../src/pet/actor";
import { draw, GROUND, WIDTH } from "../src/rory";

const world = { width: 1200, height: 700, floor: 690, scale: 3 };

/** Plays a chase against a cursor that sits still, and records what happens and when. */
function play(cursor: { x: number; y: number }, secs = 30) {
  const actor = createActor("idle");
  const chase = createChase(actor, { x: 1000, y: world.floor }, () => world);
  const events: ChaseEvent[] = [];
  const dt = 1 / 60;
  for (let t = 0; t < secs && !events.includes("released"); t += dt) {
    const frame = draw(actor.pose());
    const screen = (x: number, y: number) => ({
      x: chase.position.x + actor.face * (x - WIDTH / 2) * world.scale,
      y: chase.position.y + (y - GROUND) * world.scale,
    });
    const event = chase.step(dt, {
      cursor: { ...cursor, vx: 0, present: true },
      mouth: screen(frame.anchor!.x, frame.anchor!.y),
      paw: frame.paw && screen(...frame.paw),
    });
    if (event) events.push(event);
    expect(chase.position.x).toBeGreaterThanOrEqual(0);
    expect(chase.position.x).toBeLessThanOrEqual(world.width);
    expect(chase.position.y).toBeLessThanOrEqual(world.floor);
  }
  return events;
}

describe("chase", () => {
  it.each([
    ["near the floor", { x: 200, y: 640 }],
    ["in the middle", { x: 500, y: 380 }],
    ["high up", { x: 300, y: 80 }],
    ["in a top corner", { x: 1190, y: 10 }],
  ])(
    "catches a cursor %s and gives it back",
    (_, cursor) => {
      // She may get grumpy after a few misses first.
      expect(play(cursor).filter((e) => e !== "huff")).toEqual(["caught", "released"]);
    },
    20_000,
  );
});
