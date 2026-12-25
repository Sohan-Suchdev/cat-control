/* The celebration and the numbers. */
import type { State } from "../shared/state";
import { describeResult } from "../shared/text";
import { $, choices, closeThisTab, say } from "./page";
import type { Scene } from "./scene";

export function finished(scene: Scene, { result }: State) {
  $("tab").textContent = "cat-control";
  $("address").textContent = "";
  if (!result) {
    say("Nothing to report.", "Start a session from the toolbar.");
    return choices(["Close", () => void closeThisTab()]);
  }
  say(result.early ? "Session ended early" : "Session complete", describeResult(result));
  choices(["Done", () => void closeThisTab()]);
  scene.run(async (stage) => {
    await stage.go({ x: innerWidth / 2, y: stage.world().floor });
    stage.bubble.say(result.early ? "fine." : "you did it!!", 3);
    await stage.act(result.early ? "grumpy" : "celebrate", Infinity);
  });
}
