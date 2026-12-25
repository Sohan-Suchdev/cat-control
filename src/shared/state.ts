/* Everything the blocker remembers, and the only ways it can change. */
import { blockedSite, normaliseSite } from "./blocklist";

export const MOVES = ["swat", "shred", "chase", "push"] as const;
export type Move = (typeof MOVES)[number];

export interface Session {
  startedAt: number;
  /** Stored as a moment, not a countdown, so it survives the worker sleeping. */
  endsAt: number;
  visits: number;
  caught: number;
}

export interface Result {
  minutes: number;
  visits: number;
  caught: number;
  early: boolean;
}

export interface State {
  sites: string[];
  session: Session | null;
  /** How the last session went. */
  result: Result | null;
  /** Moves not yet played this round. */
  bag: Move[];
  lastMove: Move | null;
}

export type Action =
  | { type: "addSite"; site: string }
  | { type: "removeSite"; site: string }
  | { type: "start"; minutes: number }
  | { type: "finish"; early: boolean }
  /* `counts` is false for a reload, or a tab that was already open. */
  | { type: "visit"; url: string; counts: boolean }
  | { type: "caught" };

export interface Visit {
  move: Move;
  site: string;
  visits: number;
}

export const EMPTY_STATE: State = {
  sites: [],
  session: null,
  result: null,
  bag: [],
  lastMove: null,
};

/** Draws from a bag holding each move once, refilled when empty. */
function drawMove(bag: Move[], last: Move | null, random: () => number) {
  const full = bag.length ? bag : [...MOVES];
  // A fresh bag must not start with the move just played.
  const choices = full.filter((move) => move !== last);
  const move = choices[Math.floor(random() * choices.length)];
  return { move, bag: full.filter((other) => other !== move) };
}

export function apply(
  state: State,
  action: Action,
  now: number,
  random: () => number = Math.random,
): { state: State; visit?: Visit } {
  const { session } = state;
  switch (action.type) {
    case "addSite": {
      const site = normaliseSite(action.site);
      if (!site || state.sites.includes(site)) return { state };
      return { state: { ...state, sites: [...state.sites, site] } };
    }
    case "removeSite":
      if (session) return { state };
      return { state: { ...state, sites: state.sites.filter((s) => s !== action.site) } };
    case "start": {
      const { minutes } = action;
      if (session || !(minutes > 0 && minutes <= 24 * 60)) return { state };
      const started = { startedAt: now, endsAt: now + minutes * 60_000, visits: 0, caught: 0 };
      return { state: { ...state, session: started, result: null } };
    }
    case "finish": {
      if (!session || (!action.early && now < session.endsAt)) return { state };
      const { startedAt, endsAt, visits, caught } = session;
      const minutes = Math.round((Math.min(now, endsAt) - startedAt) / 60_000);
      const result = { minutes, visits, caught, early: now < endsAt };
      return { state: { ...state, session: null, result } };
    }
    case "visit": {
      const site = blockedSite(action.url, state.sites);
      if (!site || !session || now >= session.endsAt) return { state };
      const { move, bag } = drawMove(state.bag, state.lastMove, random);
      const visits = session.visits + (action.counts ? 1 : 0);
      return {
        state: { ...state, bag, lastMove: move, session: { ...session, visits } },
        visit: { move, site, visits },
      };
    }
    case "caught":
      if (!session) return { state };
      return { state: { ...state, session: { ...session, caught: session.caught + 1 } } };
  }
}

const isSession = (v: unknown): v is Session =>
  typeof v === "object" &&
  v !== null &&
  ["startedAt", "endsAt", "visits", "caught"].every((k) =>
    Number.isFinite((v as Record<string, unknown>)[k]),
  );

export function parseState(value: unknown): State {
  if (typeof value !== "object" || value === null) return EMPTY_STATE;
  const v = value as Partial<State>;
  if (!Array.isArray(v.sites)) return EMPTY_STATE;
  return {
    sites: v.sites.filter((s) => typeof s === "string"),
    session: isSession(v.session) ? v.session : null,
    result: v.result ?? null,
    bag: Array.isArray(v.bag) ? v.bag.filter((m) => MOVES.includes(m)) : [],
    lastMove: v.lastMove ?? null,
  };
}
