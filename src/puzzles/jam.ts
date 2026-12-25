/* Box jam: slide the boxes so Rory can walk out through the gap on the right. */
import { below, type Random } from "./random";

export const SIZE = 6;
/** Rory is one square, in the third row. She is out when she reaches the last column. */
export const EXIT = SIZE - 1;
const ROW = 2;

export interface Piece {
  across: boolean;
  length: number;
  /** The row it lies along, or the column if it stands. */
  line: number;
}

/** A piece and where it slides to. */
export type Slide = [piece: number, to: number];

export interface Jam {
  pieces: Piece[];
  start: number[];
  /** Fewest moves that solve it. */
  best: number;
}

const cell = (p: Piece, along: number) =>
  p.across ? p.line * SIZE + along : along * SIZE + p.line;

const cellsOf = (p: Piece, at: number) =>
  Array.from({ length: p.length }, (_, i) => cell(p, at + i));

/** Every slide that can be made, any distance counting as one move. */
export function movesFor(pieces: Piece[], at: number[]) {
  const taken = new Set(pieces.flatMap((p, i) => cellsOf(p, at[i])));
  const moves: Slide[] = [];
  pieces.forEach((p, i) => {
    for (const step of [-1, 1])
      for (let to = at[i] + step; to >= 0 && to + p.length <= SIZE; to += step) {
        if (taken.has(cell(p, step > 0 ? to + p.length - 1 : to))) break;
        moves.push([i, to]);
      }
  });
  return moves;
}

/** The shortest way out, or undefined if there is none within `limit` positions. */
export function solveJam(pieces: Piece[], start: number[], limit = 9000): Slide[] | undefined {
  const seen = new Map<string, [from: string, slide: Slide] | null>([[start.join(), null]]);
  const queue = [start];
  for (let i = 0; i < queue.length && queue.length < limit; i++) {
    const at = queue[i];
    if (at[0] === EXIT) {
      const path: Slide[] = [];
      for (let step = seen.get(at.join()); step; step = seen.get(step[0])) path.unshift(step[1]);
      return path;
    }
    for (const slide of movesFor(pieces, at)) {
      const next = at.map((v, k) => (k === slide[0] ? slide[1] : v));
      const key = next.join();
      if (seen.has(key)) continue;
      seen.set(key, [at.join(), slide]);
      queue.push(next);
    }
  }
  return undefined;
}

/** Drops boxes at random around Rory. */
function scatter(random: Random) {
  const pieces: Piece[] = [{ across: true, length: 1, line: ROW }];
  const start = [0];
  const taken = new Set(cellsOf(pieces[0], 0));
  for (let attempt = 0; attempt < 60 && pieces.length < 12; attempt++) {
    const piece = {
      across: random() < 0.45,
      length: random() < 0.68 ? 2 : 3,
      line: below(SIZE, random),
    };
    const at = below(SIZE + 1 - piece.length, random);
    // A box lying in her row could never get out of the way.
    if (piece.across && piece.line === ROW) continue;
    const cells = cellsOf(piece, at);
    if (cells.some((c) => taken.has(c))) continue;
    cells.forEach((c) => taken.add(c));
    pieces.push(piece);
    start.push(at);
  }
  return { pieces, start };
}

/** A new board that takes between `low` and `high` moves, as tricky as can be found quickly. */
export function makeJam(random: Random = Math.random, low = 7, high = 13): Jam {
  let found: Jam | undefined;
  for (let attempt = 1; ; attempt++) {
    const { pieces, start } = scatter(random);
    const best = solveJam(pieces, start)?.length;
    if (best && best <= high && (!found || best > found.best)) found = { pieces, start, best };
    if (found && (found.best >= low || attempt > 300)) return found;
  }
}
