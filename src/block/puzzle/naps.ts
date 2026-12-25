/* The Cat naps board: click once for a paw, twice for a cat. */
import { clashes, hintFor, makeNaps, type Mark, type Naps } from "../../puzzles/naps";
import { CATS_CLASH, choose, NAP_HINT, RULES } from "../../shared/dialogue";
import type { Make } from "./board";
import { heads } from "./heads";

const SIZE = 7;
const CLOTH = [
  "#79bdb3",
  "#ef9478",
  "#f4d06a",
  "#b8a0dc",
  "#9ec67e",
  "#84b4e2",
  "#f2adc2",
  "#cfae84",
];
const NEXT: Record<Mark, Mark> = { empty: "paw", paw: "cat", cat: "empty" };

/** Thick lines where one blanket ends and another starts. */
function edges({ n, blankets }: Naps, i: number) {
  const own = blankets[i];
  const row = Math.floor(i / n);
  const column = i % n;
  const sides = [
    [!row || blankets[i - n] !== own, "0 2px"],
    [row === n - 1 || blankets[i + n] !== own, "0 -2px"],
    [!column || blankets[i - 1] !== own, "2px 0"],
    [column === n - 1 || blankets[i + 1] !== own, "-2px 0"],
  ] as const;
  const drawn = sides.filter(([edge]) => edge).map(([, at]) => `inset ${at} #2e1d1a`);
  return drawn.join() || "none";
}

export const naps: Make = ({ board, status, say, won }) => {
  const puzzle = makeNaps(SIZE);
  const { n } = puzzle;
  const marks: Mark[] = Array<Mark>(n * n).fill("empty");
  let done = false;
  board.className = "naps";
  board.style.setProperty("--n", String(n));

  const squares = puzzle.blankets.map((blanket, i) => {
    const button = document.createElement("button");
    button.style.backgroundColor = CLOTH[blanket];
    button.style.boxShadow = edges(puzzle, i);
    return button;
  });

  function recoat() {
    const faces = heads();
    squares.forEach((button, i) =>
      button.style.setProperty("--cat", `url(${faces[puzzle.blankets[i] % faces.length]})`),
    );
  }

  function show() {
    const bad = clashes(puzzle, marks);
    squares.forEach((button, i) => {
      const clash = bad.has(i);
      button.className = `${marks[i]}${clash ? " bad" : ""}`;
      const where = `row ${Math.floor(i / n) + 1}, column ${(i % n) + 1}`;
      button.setAttribute(
        "aria-label",
        `${where}, blanket ${puzzle.blankets[i] + 1}, ${marks[i]}${clash ? ", clashes" : ""}`,
      );
    });
    if (!done && !bad.size && marks.filter((m) => m === "cat").length === n) {
      done = true;
      won();
    }
    return bad;
  }

  squares.forEach((button, i) => {
    button.onclick = () => {
      if (done) return;
      marks[i] = NEXT[marks[i]];
      const placed = marks[i] === "cat";
      if (show().has(i) && placed) say(choose(CATS_CLASH), 1.4);
    };
    button.onkeydown = (e) => {
      const step = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!step) return;
      e.preventDefault();
      squares[i + step]?.focus();
    };
  });
  recoat();
  board.replaceChildren(...squares);
  status("Click once for a paw (no cat here), twice for a cat.");
  show();

  return {
    title: "Cat naps",
    rules: RULES.naps,
    recoat,
    hint() {
      const step = done ? undefined : hintFor(puzzle, marks);
      if (!step) return false;
      marks[step.index] = step.mark;
      say(step.mark === "paw" ? NAP_HINT.wrong : NAP_HINT.placed, 1.6);
      show();
      return true;
    },
  };
};
