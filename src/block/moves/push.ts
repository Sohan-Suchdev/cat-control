/* Boops the tab along the top of the window until it falls off, then really closes it. */
import { $, closeThisTab } from "../page";
import type { MoveScene } from "./context";

export const push: MoveScene = async ({ stage, signal }) => {
  const tab = $("tab");
  signal.addEventListener("abort", () => (tab.style.transform = ""));
  const { scale } = stage;
  const box = tab.getBoundingClientRect();

  /* Her paws are about 23 art pixels ahead of her. */
  const behind = (moved: number) => ({ x: box.left + moved - 23 * scale, y: box.bottom });
  await stage.go(behind(0));
  stage.face(1);
  const boops = ["boop.", "boop.", "BOOP."];
  for (const [i, boop] of boops.entries()) {
    const moved = (i + 1) * 70;
    const shove = stage.act("push");
    stage.bubble.say(boop, 0.9);
    setTimeout(() => (tab.style.transform = `translateX(${moved}px)`), 250);
    await shove;
    if (i < boops.length - 1) await stage.go(behind(moved), 90 * scale);
  }
  tab.style.transform = `translate(${innerWidth - box.left}px, ${innerHeight}px) rotate(75deg)`;
  stage.bubble.say("oops.", 1.5);
  await stage.act("look", 1.3);
  await closeThisTab();
};
