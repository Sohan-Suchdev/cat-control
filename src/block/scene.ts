/* One scene at a time: starting another calls off the one playing. */
import { Cancelled, type Stage } from "./stage";

export function createScene(stage: Stage) {
  let controller = new AbortController();

  const cancel = () => {
    controller.abort();
    controller = new AbortController();
    stage.cancel();
  };

  return {
    stage,
    cancel,
    run(script: (stage: Stage, signal: AbortSignal) => Promise<void>) {
      cancel();
      script(stage, controller.signal).catch((error) => {
        if (!(error instanceof Cancelled)) console.error(error);
      });
    },
  };
}

export type Scene = ReturnType<typeof createScene>;
