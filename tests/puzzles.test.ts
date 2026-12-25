import { describe, expect, it } from "vitest";
import { clashes, hintFor, makeNaps, solveNaps, type Mark } from "../src/puzzles/naps";
import { EXIT, makeJam, movesFor, solveJam } from "../src/puzzles/jam";

/** Repeatable random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const solved = (n: number, solution: number[]) => {
  const marks: Mark[] = Array<Mark>(n * n).fill("empty");
  solution.forEach((column, row) => (marks[row * n + column] = "cat"));
  return marks;
};

describe("cat naps", () => {
  const boards = [1, 2, 3, 4, 5].map((seed) => makeNaps(7, seeded(seed)));

  it("has exactly one answer, and it is the one kept", () => {
    for (const board of boards) {
      expect(solveNaps(board.n, board.blankets, 5)).toEqual([board.solution]);
      expect(clashes(board, solved(board.n, board.solution)).size).toBe(0);
    }
  });

  it("has one blanket per row of the board", () => {
    for (const board of boards) expect(new Set(board.blankets).size).toBe(board.n);
  });

  it("is new every time", () => {
    expect(new Set(boards.map((b) => b.blankets.join())).size).toBe(boards.length);
  });

  it("notices cats that touch, or share a row", () => {
    const marks: Mark[] = Array<Mark>(49).fill("empty");
    marks[0] = marks[8] = "cat";
    expect([...clashes(boards[0], marks)]).toEqual([0, 8]);
  });

  it("hints by clearing a wrong cat first, then placing a right one", () => {
    const board = boards[0];
    const marks: Mark[] = Array<Mark>(49).fill("empty");
    const wrong = (board.solution[0] + 1) % 7;
    marks[wrong] = "cat";
    expect(hintFor(board, marks, seeded(1))).toEqual({ index: wrong, mark: "paw" });
    marks[wrong] = "paw";
    const next = hintFor(board, marks, seeded(1))!;
    expect(next.mark).toBe("cat");
    expect(board.solution[Math.floor(next.index / 7)]).toBe(next.index % 7);
    expect(hintFor(board, solved(7, board.solution), seeded(1))).toBeUndefined();
  });
});

describe("box jam", () => {
  const boards = [1, 2, 3, 4].map((seed) => makeJam(seeded(seed)));

  it("can always be solved in the number of moves claimed", () => {
    for (const { pieces, start, best } of boards) {
      let at = start;
      const path = solveJam(pieces, start)!;
      expect(path).toHaveLength(best);
      expect(best).toBeGreaterThan(1);
      for (const [piece, to] of path) {
        expect(movesFor(pieces, at)).toContainEqual([piece, to]);
        at = at.map((v, i) => (i === piece ? to : v));
      }
      expect(at[0]).toBe(EXIT);
    }
  });

  it("has a one-square Rory and no overlaps", () => {
    for (const { pieces, start } of boards) {
      expect(pieces[0]).toMatchObject({ length: 1, across: true });
      const cells = pieces.flatMap((p, i) =>
        Array.from({ length: p.length }, (_, k) =>
          p.across ? p.line * 6 + start[i] + k : (start[i] + k) * 6 + p.line,
        ),
      );
      expect(new Set(cells).size).toBe(cells.length);
    }
  });
});
