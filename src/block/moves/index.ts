import type { Move } from "../../shared/state";
import { chaseCursor } from "./chase";
import type { MoveScene } from "./context";

export const MOVE_SCENES: Record<Move, MoveScene> = {
  swat: chaseCursor,
  shred: chaseCursor,
  chase: chaseCursor,
  push: chaseCursor,
};
