/* The things she has noticed and may bring up. Every one is checked against what is stored. */
import { siteName } from "./blocklist";
import { dayKey, type History, shiftDay, streaks, topSites } from "./history";
import { displayName } from "./packs";
import { SHE_REMEMBERS } from "./dialogue";
import type { Session } from "./state";

const MINUTE = 60_000;
const CHANCE = 0.6;
const WORDS = "zero one two three four five six seven eight nine ten eleven twelve".split(" ");
const inWords = (n: number) => WORDS[n] ?? String(n);

export interface Facts {
  history: History;
  session: Pick<Session, "startedAt" | "visits">;
  /** The site just visited. */
  site: string;
  now: number;
}

/** Every line that is true at this blocked visit. */
export function memories({ history, session, site, now }: Facts) {
  const today = history[dayKey(now)];
  const times = today?.visits[site] ?? 0;
  const worst = today ? topSites({ today }, 1)[0]?.[1] : 0;
  const streak = streaks(history, now).current;
  // Only a day with nothing finished: otherwise it is not how long they lasted.
  const before = history[dayKey(shiftDay(now, -1))];
  const gaveUp = before?.finished ? undefined : before?.gaveUp;
  const lines: (string | false)[] = [
    times >= 3 && SHE_REMEMBERS.times(inWords(times)),
    times >= 2 && times === worst && SHE_REMEMBERS.again(displayName(site, siteName(site))),
    session.visits === 1 && now - session.startedAt >= 20 * MINUTE && SHE_REMEMBERS.doingWell,
    streak >= 3 && SHE_REMEMBERS.streak(inWords(streak)),
    !!gaveUp && SHE_REMEMBERS.yesterday(gaveUp),
  ];
  return lines.filter((line) => line !== false);
}

/** One of them, now and then, and never the one she said last. */
export function recall(
  lines: string[],
  last: string | undefined,
  random: () => number = Math.random,
): string | undefined {
  if (random() >= CHANCE) return undefined;
  const fresh = lines.filter((line) => line !== last);
  return fresh[Math.floor((random() * fresh.length) % fresh.length)];
}

/** For the corner of an ordinary page, half an hour into a session with a clean day. */
export function quietMemory(
  history: History,
  session: Pick<Session, "startedAt" | "visits"> | null,
  now: number,
) {
  // The session's own count too, in case the history was cleared part way through.
  if (!session || session.visits || now - session.startedAt < 30 * MINUTE) return undefined;
  const visits = Object.values(history[dayKey(now)]?.visits ?? {});
  return visits.length ? undefined : SHE_REMEMBERS.suspicious;
}
