/* The only way out of a session early: solve whichever puzzle she picks. */
import { choose, SOLVED } from "../../shared/dialogue";
import { send } from "../../shared/messages";
import { MAX_HINTS } from "../../shared/state";
import { loadState } from "../../shared/storage";
import { countdown } from "../../shared/text";
import type { Cat } from "../cat";
import { $ } from "../sign";
import type { Puzzle } from "./board";
import { jam } from "./jam";
import { naps } from "./naps";

/** How long the solved board stays up before the finish screen. */
export const GLOAT_MS = 3500;

export function createPuzzles(cat: Cat, back: () => void) {
  const panel = $("puzzle");
  const hintButton = $<HTMLButtonElement>("hint");
  // One or the other, and New puzzle keeps to it.
  const make = choose([naps, jam]);
  let puzzle: Puzzle;
  let used = 0;
  let solved = false;
  let started = 0;

  function showHints() {
    const left = MAX_HINTS - used;
    hintButton.textContent = left > 0 ? "Hint (1 left)" : "No hints left";
    hintButton.disabled = left <= 0 || solved;
  }

  function won() {
    solved = true;
    $("puzzle-title").textContent = "Solved!";
    $("puzzle-rules").textContent = `That took you ${countdown(Date.now() - started)}.`;
    showHints();
    cat.set("beg");
    cat.say(SOLVED, 4);
    // At once, so leaving the page now still ends the session.
    void send({ type: "finish", early: true });
  }

  function fresh() {
    if (solved) return;
    started = Date.now();
    puzzle = make({
      board: $("board"),
      status: (text) => ($("puzzle-status").textContent = text),
      say: cat.say,
      won,
    });
    $("puzzle-title").textContent = puzzle.title;
    $("puzzle-rules").textContent = puzzle.rules;
    showHints();
  }

  $("again").onclick = fresh;
  $("work").onclick = back;
  let asking = false;
  hintButton.onclick = async () => {
    if (asking) return;
    asking = true;
    // Another tab may have spent some since this one opened.
    used = (await loadState()).session?.hints ?? used;
    if (used < MAX_HINTS && puzzle.hint()) {
      used++;
      await send({ type: "hint" });
    }
    showHints();
    asking = false;
  };

  return {
    /** `spent` is how many hints this session has already had. */
    open(spent: number) {
      used = spent;
      fresh();
      panel.classList.add("in");
    },
    close: () => panel.classList.remove("in"),
    recoat: () => puzzle?.recoat(),
    get solved() {
      return solved;
    },
  };
}
