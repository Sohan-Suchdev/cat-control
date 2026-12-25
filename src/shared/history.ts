/* What happened on each day, kept on this computer only. */
import type { Action, State, Visit } from "./state";

export interface Day {
  /** Focused minutes, unrounded so that sessions add up. */
  minutes: number;
  /** Sessions seen through, and sessions given up. */
  finished: number;
  early: number;
  /** How long the last one given up that day had lasted. */
  gaveUp?: number;
  caught: number;
  /** Blocked visits by site. */
  visits: Record<string, number>;
}

/** By local date, "2026-03-07". */
export type History = Record<string, Day>;

/** About a year. */
const KEEP = 366;

const two = (n: number) => String(n).padStart(2, "0");

export function dayKey(time: number) {
  const date = new Date(time);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Noon on the calendar day `by` days from `time`, so that clock changes do not matter. */
export function shiftDay(time: number, by: number) {
  const date = new Date(time);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + by, 12).getTime();
}

const noonOf = (key: string) => {
  const [year, month, date] = key.split("-").map(Number);
  return new Date(year, month - 1, date, 12).getTime();
};

const EMPTY: Day = { minutes: 0, finished: 0, early: 0, caught: 0, visits: {} };

function change(history: History, time: number, update: (day: Day) => Partial<Day>): History {
  const key = dayKey(time);
  const day = history[key] ?? EMPTY;
  const next = { ...history, [key]: { ...day, ...update(day) } };
  const oldest = dayKey(shiftDay(time, 1 - KEEP));
  for (const stale of Object.keys(next)) if (stale < oldest) delete next[stale];
  return next;
}

/** Shares a session's minutes between the days it covered. */
function addSession(history: History, start: number, end: number, early: boolean): History {
  let next = history;
  let from = start;
  while (from < end) {
    const date = new Date(from);
    const midnight = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
    const minutes = (Math.min(end, midnight) - from) / 60_000;
    next = change(next, from, (day) => ({ minutes: day.minutes + minutes }));
    from = midnight;
  }
  const lasted = Math.max(0, Math.round((end - start) / 60_000));
  return change(next, end, (day) =>
    early ? { early: day.early + 1, gaveUp: lasted } : { finished: day.finished + 1 },
  );
}

/** Adds to the history whatever `action` did to the state `before` it. */
export function record(
  history: History,
  action: Action,
  before: State,
  visit: Visit | undefined,
  now: number,
): History {
  const { session } = before;
  if (!session) return history;
  switch (action.type) {
    case "visit":
      if (!action.counts || !visit) return history;
      return change(history, now, ({ visits }) => ({
        visits: { ...visits, [visit.site]: (visits[visit.site] ?? 0) + 1 },
      }));
    case "caught":
      return change(history, now, (day) => ({ caught: day.caught + 1 }));
    case "finish": {
      const end = Math.min(now, session.endsAt);
      return addSession(history, session.startedAt, end, now < session.endsAt);
    }
    default:
      return history;
  }
}

/** Days in a row with at least one session seen through. */
export function streaks(history: History, now: number) {
  const done = (time: number) => (history[dayKey(time)]?.finished ?? 0) > 0;
  const run = (from: number) => {
    let length = 0;
    while (done(shiftDay(from, -length))) length++;
    return length;
  };
  // Today does not break a streak until it is over.
  const current = run(now) || run(shiftDay(now, -1));
  const best = Math.max(0, ...Object.keys(history).map((key) => run(noonOf(key))));
  return { current, best };
}

/** Focused minutes on each of the last seven days, today last. */
export const week = (history: History, now: number) =>
  Array.from({ length: 7 }, (_, i) => {
    const time = shiftDay(now, i - 6);
    return { time, minutes: Math.round(history[dayKey(time)]?.minutes ?? 0) };
  });

export function topSites(history: History, count: number) {
  const sums = new Map<string, number>();
  for (const { visits } of Object.values(history))
    for (const [site, n] of Object.entries(visits)) sums.set(site, (sums.get(site) ?? 0) + n);
  return [...sums].sort((a, b) => b[1] - a[1]).slice(0, count);
}

export function totals(history: History) {
  const sum = { minutes: 0, finished: 0, early: 0, caught: 0, visits: 0 };
  for (const day of Object.values(history)) {
    sum.minutes += day.minutes;
    sum.finished += day.finished;
    sum.early += day.early;
    sum.caught += day.caught;
    for (const n of Object.values(day.visits)) sum.visits += n;
  }
  return { ...sum, minutes: Math.round(sum.minutes) };
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

export function parseHistory(value: unknown): History {
  if (!isObject(value)) return {};
  const days = Object.entries(value).flatMap(([key, day]) => {
    if (!/^\d{4}-\d\d-\d\d$/.test(key) || !isObject(day)) return [];
    const visits = Object.entries(isObject(day.visits) ? day.visits : {});
    const clean: Day = {
      minutes: count(day.minutes),
      finished: count(day.finished),
      early: count(day.early),
      caught: count(day.caught),
      visits: Object.fromEntries(visits.map(([s, n]) => [s, count(n)]).filter(([, n]) => n)),
      ...(typeof day.gaveUp === "number" ? { gaveUp: count(day.gaveUp) } : {}),
    };
    return [[key, clean] as const];
  });
  return Object.fromEntries(days);
}
