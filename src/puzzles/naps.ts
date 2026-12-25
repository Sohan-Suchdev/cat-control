/* Cat naps: one cat in every row, column and blanket, and no two cats touching. */
import { below, type Random, shuffle } from "./random";

export interface Naps {
  n: number;
  /** Which blanket each square belongs to, row by row. */
  blankets: number[];
  /** The column of the cat in each row. */
  solution: number[];
}

export type Mark = "empty" | "paw" | "cat";

const neighbours = (i: number, n: number) => {
  const found: number[] = [];
  if (i >= n) found.push(i - n);
  if (i < n * (n - 1)) found.push(i + n);
  if (i % n) found.push(i - 1);
  if (i % n < n - 1) found.push(i + 1);
  return found;
};

/** Every way of placing the cats, stopping once `limit` have been found. */
export function solveNaps(n: number, blankets: number[], limit = 2) {
  const found: number[][] = [];
  const columns: number[] = [];
  const place = (row: number, usedColumns: number, usedBlankets: number) => {
    if (found.length >= limit) return;
    if (row === n) return void found.push([...columns]);
    for (let column = 0; column < n; column++) {
      const blanket = blankets[row * n + column];
      if (usedColumns & (1 << column) || usedBlankets & (1 << blanket)) continue;
      if (row && Math.abs(columns[row - 1] - column) < 2) continue;
      columns[row] = column;
      place(row + 1, usedColumns | (1 << column), usedBlankets | (1 << blanket));
    }
  };
  place(0, 0, 0);
  return found;
}

/** Whether a blanket is still in one piece. */
function joined(blankets: number[], blanket: number, n: number) {
  const size = blankets.filter((b) => b === blanket).length;
  const seen = new Set([blankets.indexOf(blanket)]);
  const queue = [...seen];
  while (queue.length)
    for (const next of neighbours(queue.pop()!, n))
      if (blankets[next] === blanket && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
  return seen.size === size;
}

/** Cats that could be an answer, with one blanket grown outward from each. */
function grow(n: number, random: Random): Naps {
  let solution: number[];
  do solution = shuffle([...Array(n).keys()], random);
  while (solution.some((column, row) => row && Math.abs(column - solution[row - 1]) < 2));

  const blankets = Array<number>(n * n).fill(-1);
  solution.forEach((column, row) => (blankets[row * n + column] = row));
  for (let left = n * n - n; left > 0;) {
    const i = below(n * n, random);
    if (blankets[i] < 0) continue;
    const free = neighbours(i, n).filter((k) => blankets[k] < 0);
    if (!free.length) continue;
    blankets[free[below(free.length, random)]] = blankets[i];
    left--;
  }
  return { n, blankets, solution };
}

/** Recolours one square so that the answer `other` no longer works. */
function spoil({ n, blankets, solution }: Naps, other: number[], random: Random) {
  const cells = other.flatMap((c, row) => (c === solution[row] ? [] : [row * n + c]));
  for (const i of shuffle(cells, random)) {
    const old = blankets[i];
    for (const next of shuffle(neighbours(i, n), random)) {
      if (blankets[next] === old) continue;
      blankets[i] = blankets[next];
      if (joined(blankets, old, n)) return true;
      blankets[i] = old;
    }
  }
  return false;
}

/** A new board with exactly one answer. */
export function makeNaps(n = 7, random: Random = Math.random): Naps {
  for (;;) {
    const board = grow(n, random);
    for (let attempt = 0; attempt < 80; attempt++) {
      const other = solveNaps(n, board.blankets, 3).find((answer) =>
        answer.some((column, row) => column !== board.solution[row]),
      );
      if (!other) {
        const sizes = board.solution.map((_, b) => board.blankets.filter((v) => v === b).length);
        // Too many one-square blankets, or one huge one, is no puzzle.
        if (sizes.filter((s) => s === 1).length > 1 || Math.max(...sizes) > n * 2) break;
        return board;
      }
      if (!spoil(board, other, random)) break;
    }
  }
}

/** The squares holding a cat that breaks a rule. */
export function clashes({ n, blankets }: Naps, marks: Mark[]) {
  const cats = marks.flatMap((mark, i) => (mark === "cat" ? [i] : []));
  const bad = new Set<number>();
  for (const a of cats)
    for (const b of cats) {
      if (a >= b) continue;
      const rows = Math.abs(Math.floor(a / n) - Math.floor(b / n));
      const columns = Math.abs((a % n) - (b % n));
      if (!rows || !columns || blankets[a] === blankets[b] || (rows < 2 && columns < 2))
        bad.add(a).add(b);
    }
  return bad;
}

/** Takes away a wrong cat if there is one, otherwise places a right one. */
export function hintFor(board: Naps, marks: Mark[], random: Random = Math.random) {
  const { n, solution } = board;
  const wrong = marks.findIndex((m, i) => m === "cat" && solution[Math.floor(i / n)] !== i % n);
  if (wrong >= 0) return { index: wrong, mark: "paw" as const };
  const missing = shuffle([...Array(n).keys()], random).find(
    (row) => marks[row * n + solution[row]] !== "cat",
  );
  if (missing === undefined) return undefined;
  return { index: missing * n + solution[missing], mark: "cat" as const };
}
