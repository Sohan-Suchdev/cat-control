import { describe, expect, it } from "vitest";
import { createBrain, LINE_GAP, QUIET_BEFORE_LINE, SLEEP_AFTER } from "../src/pet/brain";

/** Ticks once a second and collects what happened. */
function run(brain: ReturnType<typeof createBrain>, from: number, to: number) {
  const moods = new Set<string>();
  const lines: number[] = [];
  for (let now = from; now <= to; now += 1) {
    const { mood, line } = brain.tick(now);
    moods.add(mood);
    if (line) lines.push(now);
  }
  return { moods, lines };
}

describe("brain", () => {
  it("idles, looks and grooms while you are around", () => {
    let seed = 0;
    const brain = createBrain(0, () => (seed = (seed + 0.37) % 1));
    const { moods } = run(brain, 0, SLEEP_AFTER - 1);
    expect([...moods].sort()).toEqual(["groom", "idle", "look"]);
  });

  it("sleeps after a long quiet and wakes with a stretch", () => {
    const brain = createBrain(0, () => 0.5);
    run(brain, 0, SLEEP_AFTER);
    expect(brain.tick(SLEEP_AFTER + 1).mood).toBe("sleep");
    brain.activity(SLEEP_AFTER + 2);
    expect(brain.tick(SLEEP_AFTER + 2).mood).toBe("stretch");
    expect(brain.tick(SLEEP_AFTER + 5).mood).toBe("idle");
  });

  it("speaks only occasionally, and never in her sleep", () => {
    const brain = createBrain(0, () => 0.5);
    const { lines } = run(brain, 0, SLEEP_AFTER * 4);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toBeGreaterThanOrEqual(QUIET_BEFORE_LINE);
  });

  it("waits between lines even if you keep going quiet", () => {
    const brain = createBrain(0, () => 0.5);
    let count = 0;
    for (let start = 0; start < LINE_GAP; start += QUIET_BEFORE_LINE + 10) {
      brain.activity(start);
      count += run(brain, start, start + QUIET_BEFORE_LINE + 9).lines.length;
    }
    expect(count).toBe(1);
  });
});
