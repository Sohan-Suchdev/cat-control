/* The new tab: her room with her living in it, the time, a search box and the session. */
import { createStage } from "../block/stage";
import { scatter } from "../content/scatter";
import { watchSearches } from "../content/watchSearches";
import { followCat } from "../pet/follow";
import { catName, followName } from "../pet/followName";
import { followTheme } from "../pet/followTheme";
import { siteName } from "../shared/blocklist";
import { choose, SEARCH_SLAP } from "../shared/dialogue";
import { isSessionLength, parseDuration } from "../shared/duration";
import { send } from "../shared/messages";
import { parseState, type State } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { countdown, typedLength } from "../shared/text";
import { asAddress } from "./address";
import { potter } from "./potter";
import { pounceOn } from "./slap";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const query = $<HTMLInputElement>("q");
const length = $<HTMLInputElement>("length");

let state: State;

function clock() {
  const now = new Date();
  $("clock").textContent = now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  $("date").textContent = now.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function showSession() {
  const { session } = state;
  $("begin").hidden = Boolean(session);
  $("left").hidden = !session;
  if (session) $("left").textContent = `${countdown(session.endsAt - Date.now())} to go`;
}

function showName() {
  document.title = `${catName()}'s room`;
  $("room").setAttribute("aria-label", `${catName()} the cat in her room`);
}

async function room() {
  await followName(showName);
  showName();
  let redecorate = () => {};
  await followCat(() => redecorate());
  const theme = await followTheme(() => redecorate());
  const stage = createStage($<HTMLCanvasElement>("room"), () => {}, theme.night);
  redecorate = stage.repaint;
  const live = () =>
    stage.play(
      potter(stage.world, () => stage.still.matches),
      true,
    );
  stage.home();
  live();

  let leaping = false;
  // Where she was walking to has moved, so she starts again from the pillow.
  addEventListener("resize", () => {
    if (leaping) return;
    stage.home();
    live();
  });
  watchSearches((field, site, slap) => {
    if (leaping) return;
    const box = field.getBoundingClientRect();
    const hit = () => {
      slap();
      stage.world.cat.say(choose(SEARCH_SLAP), 2.4);
    };
    if (stage.still.matches) return hit();
    leaping = true;
    stage.hold();
    stage.world.cat.set("idle");
    pounceOn(
      stage.world.cat,
      box,
      () => {
        hit();
        scatter(document.body, box, siteName(site));
      },
      () => {
        leaping = false;
        live();
      },
    );
  });
}

$("search").onsubmit = (event) => {
  event.preventDefault();
  const text = query.value.trim();
  if (!text) return;
  const address = asAddress(text);
  if (address) location.assign(address);
  // The browser's own default search engine, whichever the user chose.
  else void chrome.search.query({ text, disposition: "CURRENT_TAB" });
};

$("begin").onsubmit = (event) => {
  event.preventDefault();
  const minutes = parseDuration(length.value);
  $("note").textContent =
    minutes === null
      ? "Try 90, 1h 30m or 1:30: from 1 minute to 12 hours."
      : state.sites.length
        ? ""
        : "Nothing is on the block list yet: add sites from the toolbar button.";
  if (minutes === null) return;
  void chrome.storage.local.set({ minutes });
  void send({ type: "start", minutes });
};

async function main() {
  clock();
  const { minutes } = await chrome.storage.local.get("minutes");
  length.value = typedLength(
    typeof minutes === "number" && isSessionLength(minutes) ? minutes : 25,
  );
  state = await loadState();
  showSession();
  watch("state", (value) => {
    state = parseState(value);
    $("note").textContent = "";
    showSession();
  });
  watch("minutes", (value) => {
    if (typeof value === "number") length.value = typedLength(value);
  });
  setInterval(() => {
    clock();
    showSession();
  }, 1000);
  await room();
}

void main();
