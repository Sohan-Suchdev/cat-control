/* Everything the blocker remembers, and the only ways it can change. */
import { blockedSite, normaliseSite } from "./blocklist";
import { isSessionLength } from "./duration";

export const MOVES = ["swat", "shred", "grab", "push"] as const;
export type Move = (typeof MOVES)[number];

export interface Session {
  startedAt: number;
  /** Stored as a moment, not a countdown, so it survives the worker sleeping. */
  endsAt: number;
  visits: number;
  caught: number;
  /** Puzzle hints used, so a new puzzle does not bring it back. */
  hints: number;
}

export const MAX_HINTS = 1;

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
  | { type: "addSites"; sites: string[] }
  | { type: "removeSites"; sites: string[] }
  | { type: "start"; minutes: number }
  | { type: "finish"; early: boolean }
  /* `counts` is false for a reload, or a tab that was already open. */
  | { type: "visit"; url: string; counts: boolean }
  | { type: "caught" }
  | { type: "hint" };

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
    case "addSites": {
      const added = action.sites.map(normaliseSite).filter((s): s is string => Boolean(s));
      const sites = [...new Set([...state.sites, ...added])];
      return sites.length === state.sites.length ? { state } : { state: { ...state, sites } };
    }
    case "removeSites": {
      // Nothing comes off the list while a session is running.
      if (session) return { state };
      const sites = state.sites.filter((s) => !action.sites.includes(s));
      return { state: { ...state, sites } };
    }
    case "start": {
      const { minutes } = action;
      if (session || !isSessionLength(minutes)) return { state };
      const endsAt = now + minutes * 60_000;
      const started = { startedAt: now, endsAt, visits: 0, caught: 0, hints: 0 };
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
    case "hint":
      if (!session || session.hints >= MAX_HINTS) return { state };
      return { state: { ...state, session: { ...session, hints: session.hints + 1 } } };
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
    session: isSession(v.session) ? { ...v.session, hints: Number(v.session.hints) || 0 } : null,
    result: v.result ?? null,
    bag: Array.isArray(v.bag) ? v.bag.filter((m) => MOVES.includes(m)) : [],
    lastMove: v.lastMove ?? null,
  };
}
