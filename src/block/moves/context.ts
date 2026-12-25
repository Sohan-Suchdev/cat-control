import type { Stage } from "../stage";

export interface MoveContext {
  stage: Stage;
  /** Where loose things such as the fake cursor and claw marks are drawn. */
  layer: HTMLElement;
  /** The blocked site's domain. */
  site: string;
  /** Times she has had to do this during the session. */
  visits: number;
  /** Aborted when the scene is called off, so effects can tidy up. */
  signal: AbortSignal;
  onCaught: () => void;
}

export type MoveScene = (context: MoveContext) => Promise<void>;

export const pick = <T>(options: T[]): T => options[Math.floor(Math.random() * options.length)];
