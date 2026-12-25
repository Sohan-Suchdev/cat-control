/* What the extension pages and the background worker say to each other. */
import type { Action, Move } from "./state";

export interface Bit {
  /** Centre and size, in CSS pixels of the pictured page. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Letter extends Bit {
  ch: string;
  font: string;
}

/** The things on a page that can be knocked off. */
export interface Bits {
  letters: Letter[];
  blocks: Bit[];
  /** The size of the window they were found in. */
  width: number;
  height: number;
}

/** What a block page is to play. Handed over once, then forgotten. */
export interface Arrival {
  move: Move;
  site: string;
  visits: number;
  snapshot?: string;
  bits?: Bits;
}

export type Request = Action | { type: "arrive" } | { type: "clearHistory" };

export const send = (action: Action): Promise<unknown> => chrome.runtime.sendMessage(action);

export const arrive = (): Promise<Arrival | null> =>
  chrome.runtime.sendMessage({ type: "arrive" } satisfies Request);
