/* Runs from the very start of pages on the four sites, and keeps their hidden parts hidden as
   the page changes its own address. */
import { parseState, type State } from "../shared/state";
import { activeCss, activeSwitches, type Hide, parseHide, shortsAsWatch } from "./rules";

const STYLE = "cat-control-hide";

function start() {
  let hide: Hide = parseHide(undefined);
  let state: State | undefined;
  let address = "";

  // A copy left by the extension before it was updated is replaced.
  document.getElementById(STYLE)?.remove();
  const style = document.createElement("style");
  style.id = STYLE;

  const inSession = () => Boolean(state?.session && Date.now() < state.session.endsAt);

  function apply() {
    // Updated, reloaded or switched off: these listeners live on, and must hide nothing.
    if (!chrome.runtime?.id) {
      clearInterval(timer);
      return style.remove();
    }
    address = location.href;
    const active = activeSwitches(address, hide, inSession());
    const watch = shortsAsWatch(address);
    if (watch && active.some((s) => s.id === "youtube-shorts")) return location.replace(watch);
    const css = activeCss(address, hide, inSession());
    if (style.textContent !== css) style.textContent = css;
    if (!style.isConnected) document.documentElement?.append(style);
  }

  /** Addresses change and tabs are drawn without a new page, so look again now and then. */
  function check() {
    apply();
    if (!chrome.runtime?.id) return;
    for (const { preferSecondTab } of activeSwitches(location.href, hide, inSession())) {
      if (!preferSecondTab?.path.test(location.pathname)) continue;
      const [first, second] = document.querySelectorAll<HTMLElement>(preferSecondTab.tabs);
      if (first?.getAttribute("aria-selected") === "true") second?.click();
    }
  }

  void chrome.storage.local.get(["hide", "state"]).then((stored) => {
    hide = parseHide(stored.hide);
    state = parseState(stored.state);
    apply();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.hide) hide = parseHide(changes.hide.newValue);
    if (changes.state) state = parseState(changes.state.newValue);
    if (changes.hide || changes.state) apply();
  });

  const moved = () => location.href !== address && apply();
  for (const type of ["popstate", "yt-navigate-start", "yt-navigate-finish"])
    addEventListener(type, moved, true);
  const timer = setInterval(check, 500);
}

const scope = globalThis as { catControlHiding?: boolean };
if (!scope.catControlHiding) {
  scope.catControlHiding = true;
  start();
}
