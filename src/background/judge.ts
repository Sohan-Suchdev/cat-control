/* What to do with a blocked tab while its real page loads. No chrome APIs here. */
export const LOOK_MS = 900;
export const GIVE_UP_MS = 3000;
/** Letters and pictures that make a half-loaded page worth destroying. */
const ENOUGH = 20;

export interface Look {
  /** Milliseconds since the page arrived. */
  elapsed: number;
  complete: boolean;
  /** Whether the tab is the one on screen in its window. */
  active: boolean;
  /** Whether it is still on a blocked site. */
  blocked: boolean;
  inSession: boolean;
}

/** wait: look again soon. snapshot: take its picture. room: go without one. leave: do nothing. */
export type Verdict = "wait" | "snapshot" | "room" | "leave";

export function judge({ elapsed, complete, active, blocked, inSession }: Look): Verdict {
  if (!blocked || !inSession) return "leave";
  // Only the tab on screen can be pictured; anything else would capture a different page.
  if (!active) return "room";
  if (elapsed < LOOK_MS) return "wait";
  return complete || elapsed >= GIVE_UP_MS ? "snapshot" : "wait";
}

/** A finished page is used as it is; an unfinished one only if there is something on it. */
export const worthSnapshot = (complete: boolean, things: number) => complete || things >= ENOUGH;
