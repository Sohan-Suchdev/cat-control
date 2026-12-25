import type { Move } from "../../shared/state";
import { chaseCursor } from "./chase";
import type { MoveScene } from "./context";
import { push } from "./push";
import { shred } from "./shred";
import { swat } from "./swat";

export const MOVE_SCENES: Record<Move, MoveScene> = { swat, shred, chase: chaseCursor, push };
