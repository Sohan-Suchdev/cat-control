/* What the two puzzle boards need from the panel around them, and give back to it. */
import type { Cat } from "../cat";

export interface Table {
  board: HTMLElement;
  status(text: string): void;
  say: Cat["say"];
  won(): void;
}

export interface Puzzle {
  title: string;
  rules: string;
  /** Does one step for the player. Returns false if there was nothing to do. */
  hint(): boolean;
  /** Redraws its cats after a different one is picked. */
  recoat(): void;
}

export type Make = (table: Table) => Puzzle;
