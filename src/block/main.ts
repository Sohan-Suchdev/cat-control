/* One page, three uses: the block itself, giving up early (?quit) and the finish (?done). */
import { followCat } from "../pet/follow";
import { catName, followName } from "../pet/followName";
import { followTheme } from "../pet/followTheme";
import { blockedSite, siteName } from "../shared/blocklist";
import { arrival, BACK_TO_WORK, DONE } from "../shared/dialogue";
import { parseHistory, streaks } from "../shared/history";
import { memories, recall } from "../shared/remember";
import { type Arrival, arrive, send } from "../shared/messages";
import { displayName } from "../shared/packs";
import { parseState, type State } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { countdown, describeResult, describeStreak } from "../shared/text";
import { createGrab } from "./moves/grab";
import { push } from "./moves/push";
import { shred } from "./moves/shred";
import { swat } from "./moves/swat";
import { loadPage } from "./page";
import { createPuzzles, GLOAT_MS } from "./puzzle/panel";
import type { Move } from "./script";
import { createSign } from "./sign";
import { createStage, type Stage } from "./stage";
import { closeThisTab, goBack } from "./tab";

const MOVES: Record<"shred" | "swat" | "push", Move> = { shred, swat, push };

/** The address that was blocked, if it is a real web address. */
function target() {
  const url = location.hash.slice(1);
  return /^https?:\/\//i.test(url) ? url : undefined;
}

const sign = createSign();
let stage: Stage;
let grab: ReturnType<typeof createGrab>;
let ticking: ReturnType<typeof setInterval> | undefined;

function showOpen(line: string) {
  clearInterval(ticking);
  const url = target();
  sign.write(
    "All yours.",
    line,
    url ? ["Open the site", () => location.replace(url)] : ["Back", goBack],
  );
  sign.hang();
}

function finished({ result }: State) {
  clearInterval(ticking);
  stage.home();
  stage.hold();
  if (!result) {
    sign.write("Nothing to report.", "Start a session from the toolbar.", [
      "Close",
      () => void closeThisTab(),
    ]);
    return sign.hang();
  }
  sign.write(
    result.early ? "Session ended early" : "Session complete",
    describeResult(result),
    ["Done", () => void closeThisTab()],
    ["Stats", () => location.assign("stats.html")],
  );
  sign.hang();
  void chrome.storage.local.get("history").then(({ history }) => {
    const { current } = streaks(parseHistory(history), Date.now());
    sign.line(`${describeResult(result)} · ${describeStreak(current)}`);
  });
  stage.world.cat.set(result.early ? "grumpy" : "celebrate");
  stage.world.cat.say(result.early ? DONE.early : DONE.full, 4);
}

/** The blocked-site sign, with the time left counting down. */
function closedSign(state: State, site: string, onQuit: () => void) {
  const left = () =>
    `${catName()} has seen to it. ${countdown((state.session?.endsAt ?? 0) - Date.now())} to go.`;
  sign.write(
    `${displayName(site, siteName(site))} is closed`,
    left(),
    [
      "Back to work",
      () => {
        stage.world.cat.say(BACK_TO_WORK, 2);
        setTimeout(goBack, 700);
      },
    ],
    ["End early", onQuit],
  );
  ticking = setInterval(() => {
    sign.line(left());
    // The alarm can be a little late.
    if (state.session && Date.now() >= state.session.endsAt)
      void send({ type: "finish", early: false });
  }, 1000);
}

/** Now and then, something true from before to say about this visit. */
async function remember(state: State, visit: Arrival) {
  const stored = await chrome.storage.local.get(["history", "remembered"]);
  if (!state.session) return undefined;
  const history = parseHistory(stored.history);
  const facts = { history, session: state.session, site: visit.site, now: Date.now() };
  const line = recall(memories(facts), stored.remembered as string | undefined);
  if (line) void chrome.storage.local.set({ remembered: line });
  return line;
}

/** Plays whatever the background chose for this visit, or goes straight to her room. */
async function play(visit: Arrival | null) {
  const { world } = stage;
  if (visit) world.visits = visit.visits;
  const usual = () => world.remark ?? arrival(world.visits);
  if (stage.still.matches || !visit) {
    // With reduced motion there is no theatre, just the closed room.
    stage.home();
    sign.hang();
    if (visit) world.cat.say(usual(), 2.4);
    return stage.rest();
  }
  if (visit.move === "grab") return stage.play(grab.run());
  const page =
    visit.snapshot && visit.bits
      ? await loadPage(visit.snapshot, visit.bits, world.view).catch(() => undefined)
      : undefined;
  if (!page) {
    stage.home();
    sign.hang();
    world.cat.say(usual(), 2.4);
    return stage.rest();
  }
  world.dark = 1;
  stage.play(MOVES[visit.move](world, page));
}

async function main() {
  let state = await loadState();
  // The timer may have run out while the alarm was still on its way.
  if (state.session && Date.now() >= state.session.endsAt) {
    await send({ type: "finish", early: false });
    state = await loadState();
  }
  const mode = location.search;
  const url = target();
  const site = url && blockedSite(url, state.sites);
  const visit = await arrive();
  await document.fonts.load("700 22px 'Pixelify Sans'").catch(() => {});

  let redecorate = () => {};
  await followCat(() => redecorate());
  const theme = await followTheme(() => redecorate());
  const label = () => $canvas().setAttribute("aria-label", `${catName()} the cat in her room`);
  await followName(label);
  label();
  stage = createStage($canvas(), sign.hang, theme.night);
  grab = createGrab(stage.world, () => void send({ type: "caught" }));
  const puzzles = createPuzzles(stage.world.cat, () => {
    if (mode === "?quit") return goBack();
    puzzles.close();
    sign.hang();
  });
  redecorate = () => {
    stage.repaint();
    puzzles.recoat();
  };
  const openPuzzle = (spent: number) => {
    grab.give();
    stage.home();
    stage.rest();
    sign.lift();
    puzzles.open(spent);
  };

  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && grab.give()) stage.rest();
  });
  let running = Boolean(state.session);
  watch("state", (value) => {
    const next = parseState(value);
    const ended = running && !next.session;
    running = Boolean(next.session);
    state = next;
    if (!ended) return;
    grab.give();
    if (mode === "?quit" || next.result?.early) {
      // A solved board stays up for a moment first.
      return void setTimeout(
        () => {
          puzzles.close();
          finished(next);
        },
        puzzles.solved ? GLOAT_MS : 0,
      );
    }
    puzzles.close();
    stage.home();
    stage.rest();
    showOpen("The session is over.");
  });

  if (mode === "?done") return finished(state);
  if (!state.session || (mode !== "?quit" && !site)) {
    stage.home();
    stage.rest();
    return showOpen("Nothing is blocking this right now.");
  }
  if (mode === "?quit") return openPuzzle(state.session.hints);
  closedSign(state, site!, () => openPuzzle(state.session?.hints ?? 0));
  if (visit) stage.world.remark = await remember(state, visit);
  await play(visit);
}

const $canvas = () => document.getElementById("room") as HTMLCanvasElement;

// Web pages can put this one in a frame; do nothing there.
if (window.top === window) void main();
