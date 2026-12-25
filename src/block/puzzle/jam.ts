/* The Box jam board: drag the boxes, or move a focused one with the arrow keys. */
import { EXIT, makeJam, movesFor, SIZE, solveJam } from "../../puzzles/jam";
import { catName } from "../../pet/followName";
import { clamp } from "../../rory/math";
import { JAM_HINT, RULES } from "../../shared/dialogue";
import type { Make } from "./board";
import { sitter } from "./heads";

const CELL = 100 / SIZE;

export const jam: Make = ({ board, status, say, won }) => {
  const { pieces, start, best } = makeJam();
  const at = [...start];
  let moves = 0;
  let done = false;
  board.className = "jam";
  const tell = () => status(`Moves: ${moves}. It can be done in ${best}.`);

  const rory = Object.assign(new Image(), { alt: "" });
  const recoat = () => void (rory.src = sitter());
  recoat();

  const buttons = pieces.map((piece, k) => {
    const button = document.createElement("button");
    button.className = k ? `crate ${piece.across ? "h" : "v"}` : "rory";
    button.setAttribute(
      "aria-label",
      k
        ? `box ${k}, slides ${piece.across ? "left and right" : "up and down"}`
        : `${catName()}, slides left and right`,
    );
    button.style.width = `${(piece.across ? piece.length : 1) * CELL}%`;
    button.style.height = `${(piece.across ? 1 : piece.length) * CELL}%`;
    if (k) button.append(document.createElement("i"));
    else button.append(rory);
    return button;
  });

  function place(k: number) {
    const { across, line } = pieces[k];
    buttons[k].style.left = `${(across ? at[k] : line) * CELL}%`;
    buttons[k].style.top = `${(across ? line : at[k]) * CELL}%`;
  }

  /** How far a piece can go each way right now. */
  function span(k: number): [number, number] {
    const reachable = movesFor(pieces, at).flatMap(([piece, to]) => (piece === k ? [to] : []));
    return [Math.min(at[k], ...reachable), Math.max(at[k], ...reachable)];
  }

  function move(k: number, to: number) {
    if (to !== at[k]) {
      at[k] = to;
      moves++;
      tell();
    }
    place(k);
    if (!done && k === 0 && to === EXIT) {
      done = true;
      won();
    }
  }

  pieces.forEach((piece, k) => {
    const button = buttons[k];
    const side = piece.across ? "left" : "top";
    button.onpointerdown = (down) => {
      if (done) return;
      button.setPointerCapture(down.pointerId);
      const cell = board.clientWidth / SIZE;
      const from = piece.across ? down.clientX : down.clientY;
      const [low, high] = span(k);
      const was = at[k];
      let now = was;
      button.classList.add("drag");
      button.onpointermove = (e) => {
        now = clamp(was + ((piece.across ? e.clientX : e.clientY) - from) / cell, low, high);
        button.style[side] = `${now * CELL}%`;
      };
      button.onpointerup = button.onpointercancel = () => {
        button.onpointermove = button.onpointerup = button.onpointercancel = null;
        button.classList.remove("drag");
        move(k, Math.round(now));
      };
    };
    button.onkeydown = (e) => {
      const keys: Record<string, number> = piece.across
        ? { ArrowLeft: -1, ArrowRight: 1 }
        : { ArrowUp: -1, ArrowDown: 1 };
      const step = keys[e.key];
      if (!step || done) return;
      e.preventDefault();
      move(k, clamp(at[k] + step, ...span(k)));
    };
    place(k);
  });
  board.replaceChildren(...buttons);
  tell();

  return {
    title: "Box jam",
    rules: RULES.jam(catName()),
    recoat,
    hint() {
      const next = done ? undefined : solveJam(pieces, at, 60_000)?.[0];
      if (!next) return false;
      buttons[next[0]].focus();
      move(...next);
      say(JAM_HINT, 1.4);
      return true;
    },
  };
};
