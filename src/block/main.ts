/* One page, three uses: the block itself, giving up early (?quit) and the finish (?done). */
import { send } from "../shared/messages";
import { parseState } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { blocked, showOpen } from "./blocked";
import { finished } from "./done";
import { $ } from "./page";
import { quit } from "./quit";
import { createScene } from "./scene";
import { createStage } from "./stage";

async function main() {
  let state = await loadState();
  // The timer may have run out while the alarm was still on its way.
  if (state.session && Date.now() >= state.session.endsAt) {
    await send({ type: "finish", early: false });
    state = await loadState();
  }
  const scene = createScene(createStage($("layer")));
  const mode = location.search;
  if (mode === "?quit") quit(scene, state);
  else if (mode === "?done") finished(scene, state);
  else await blocked(scene, state);

  let running = Boolean(state.session);
  watch("state", (value) => {
    const next = parseState(value);
    const ended = running && !next.session;
    running = Boolean(next.session);
    if (!ended) return;
    if (mode === "?quit") finished(scene, next);
    else if (mode !== "?done") {
      scene.cancel();
      const url = location.hash.slice(1);
      showOpen(/^https?:\/\//i.test(url) ? url : undefined, "The session is over.");
      scene.run((stage) => stage.act("celebrate", Infinity));
    }
  });
}

// Web pages can put this one in a frame; do nothing there.
if (window.top === window) void main();
