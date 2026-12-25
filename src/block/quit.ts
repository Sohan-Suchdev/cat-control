/* Giving up early: she asks, begs, asks again, and then you have to catch her. */
import { send } from "../shared/messages";
import type { State } from "../shared/state";
import { catchGame } from "./game";
import { $, choices, closeThisTab, say } from "./page";
import type { Scene } from "./scene";

export function quit(scene: Scene, { session }: State) {
  $("tab").textContent = "cat-control";
  $("address").textContent = "";
  if (!session) {
    say("There is no session running.", "");
    return choices(["Close", () => void closeThisTab()]);
  }

  const stay = () => {
    choices();
    say("Good choice.", "Back you go.");
    scene.run(async (stage) => {
      stage.bubble.say("good choice.", 1.5);
      await stage.act("celebrate", 1.6);
      await closeThisTab();
    });
  };

  const ask = (title: string, sub: string, plea: string | undefined, go: [string, () => void]) => {
    say(title, sub);
    choices(["Keep working", stay], go);
    scene.run(async (stage) => {
      await stage.go({ x: innerWidth / 2, y: stage.world().floor });
      stage.face(1);
      if (plea) stage.bubble.say(plea, 3);
      await stage.act(plea ? "beg" : "look", Infinity);
    });
  };

  const play = () => {
    say("Then catch me.", "Click Rory 3 times to end the session. Or press Enter on her.");
    choices(["Never mind", stay]);
    scene.run(async (stage, signal) => {
      await catchGame(stage, $("layer"), signal);
      await send({ type: "finish", early: true });
    });
  };

  ask("Are you sure?", "Rory thinks you were doing so well.", undefined, [
    "I want to stop",
    () =>
      ask("Really sure?", "She is doing the eyes.", "please?", [
        "Still want to stop",
        () => ask("Last chance.", "Look at her.", "after everything?", ["Catch her", play]),
      ]),
  ]);
}
