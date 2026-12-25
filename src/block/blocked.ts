/* What happens when you try a blocked site. */
import { blockedSite } from "../shared/blocklist";
import { send } from "../shared/messages";
import type { State } from "../shared/state";
import { MOVE_SCENES } from "./moves";
import { pick } from "./moves/context";
import { $, choices, goBack, say } from "./page";
import type { Scene } from "./scene";

const MILD = ["!", "oh?", "excuse me?"];
const CROSS = ["again?!", "you NEVER learn.", "right. that does it."];
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/** The address that was blocked, if it is a real web address. */
export const target = () => {
  const url = location.hash.slice(1);
  return /^https?:\/\//i.test(url) ? url : undefined;
};

export function showOpen(url: string | undefined, sub: string) {
  say("All yours.", sub);
  if (url) choices(["Open the site", () => location.replace(url)]);
  else choices(["Back", goBack]);
}

export async function blocked(scene: Scene, state: State) {
  const url = target();
  $("address").textContent = url ?? "";
  const site = url && blockedSite(url, state.sites);
  if (!site || !state.session) return showOpen(url, "Nothing is blocking this right now.");

  $("tab").textContent = site;
  say(site, "is blocked. You said you were working.");
  choices(["Back to work", goBack]);
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  const counts = location.search !== "?tab" && entry?.type !== "reload";
  const visit = await send({ type: "visit", url, counts });
  if (!visit) return showOpen(url, "The session is over.");

  scene.run(async (stage, signal) => {
    const { visits } = visit;
    stage.pace = Math.min(1.8, 1 + (visits - 1) * 0.12);
    stage.bubble.say(pick(visits < 3 ? MILD : CROSS), 1.2);
    stage.face(1);
    await stage.act(visits < 3 ? "alert" : "grumpy", 1.1);
    if (calm.matches) {
      // No theatre: the point is made, and only the tab push still does something.
      stage.bubble.say("no.", 3);
      await stage.act("grumpy", 2);
      if (visit.move !== "push") return;
    }
    await MOVE_SCENES[visit.move]({
      stage,
      layer: $("layer"),
      site,
      visits,
      signal,
      onCaught: () => void send({ type: "caught" }),
    });
    await stage.go({ x: 30 * stage.scale, y: stage.world().floor });
    stage.face(1);
    await stage.act(visits < 3 ? "idle" : "grumpy", Infinity);
  });
}
