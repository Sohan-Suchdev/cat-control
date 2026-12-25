/* What an unbothered Rory decides to do. Times are in seconds. */
import { ANIMS } from "../rory";

export type Mood = "idle" | "look" | "groom" | "sleep" | "stretch";
export type Random = () => number;

export const SLEEP_AFTER = 180;
export const QUIET_BEFORE_LINE = 60;
export const LINE_GAP = 420;
const FIDGET_EVERY = 6;

const LINES = ["you still there?", "psst.", "I am sitting very nicely.", "is that a crumb?"];

export function createBrain(start: number, random: Random = Math.random) {
  let mood: Mood = "idle";
  let since = start;
  let lastInput = start;
  let lastLine = -Infinity;

  const become = (next: Mood, now: number) => {
    mood = next;
    since = now;
  };

  return {
    /** The person did something on the page. */
    activity(now: number) {
      lastInput = now;
      if (mood === "sleep") become("stretch", now);
    },

    tick(now: number): { mood: Mood; line?: string } {
      const quiet = now - lastInput;
      if (mood === "stretch") {
        if (now - since >= ANIMS.stretch.secs) become("idle", now);
      } else if (quiet >= SLEEP_AFTER) {
        if (mood !== "sleep") become("sleep", now);
      } else if (now - since >= FIDGET_EVERY) {
        const roll = random();
        become(mood !== "idle" || roll < 0.5 ? "idle" : roll < 0.75 ? "look" : "groom", now);
      }

      if (mood !== "sleep" && quiet >= QUIET_BEFORE_LINE && now - lastLine >= LINE_GAP) {
        lastLine = now;
        return { mood, line: LINES[Math.floor(random() * LINES.length)] };
      }
      return { mood };
    },
  };
}
