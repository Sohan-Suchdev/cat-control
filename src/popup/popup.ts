import { normaliseSite } from "../shared/blocklist";
import { send } from "../shared/messages";
import { parseState, type State } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { countdown, describeResult } from "../shared/text";
import { MAX_MINUTES, MIN_MINUTES, minutesAt, stepMinutes } from "./dial";

const $ = <T extends Element = HTMLElement>(id: string) =>
  document.getElementById(id) as unknown as T;
const dial = $<SVGSVGElement>("dial");
const input = $<HTMLInputElement>("site");

let state: State;
let minutes = 25;

/** The dial sets the length before a session and counts down during one. */
function drawDial() {
  const { session } = state;
  const left = session ? Math.max(0, session.endsAt - Date.now()) : 0;
  const fraction = session ? left / (session.endsAt - session.startedAt) : minutes / MAX_MINUTES;
  $("arc").style.strokeDashoffset = String(100 * (1 - fraction));
  const angle = fraction * Math.PI * 2;
  $("handle").setAttribute("cx", String(85 + 70 * Math.sin(angle)));
  $("handle").setAttribute("cy", String(85 - 70 * Math.cos(angle)));
  $("handle").style.display = session ? "none" : "";
  $("time").textContent = session ? countdown(left) : String(minutes);
  $("unit").textContent = session ? "to go" : "minutes";
  dial.setAttribute("aria-valuemin", String(MIN_MINUTES));
  dial.setAttribute("aria-valuemax", String(MAX_MINUTES));
  dial.setAttribute("aria-valuenow", String(minutes));
  dial.setAttribute("aria-disabled", String(Boolean(session)));
}

function render() {
  const { session, sites, result } = state;
  $("start").hidden = Boolean(session);
  $("stop").hidden = !session;
  $("result").hidden = Boolean(session) || !result;
  if (result) $("result").textContent = `Last session. ${describeResult(result)}`;
  $("hint").textContent = session
    ? "You can add sites, but not remove them."
    : sites.length
      ? ""
      : "Add a site to give her something to guard.";
  $("sites").replaceChildren(
    ...sites.map((site) => {
      const item = document.createElement("li");
      item.append(site);
      if (!session) {
        const remove = document.createElement("button");
        remove.textContent = "×";
        remove.setAttribute("aria-label", `Remove ${site}`);
        remove.onclick = () => void send({ type: "removeSites", sites: [site] });
        item.append(remove);
      }
      return item;
    }),
  );
  drawDial();
}

function setMinutes(value: number) {
  minutes = value;
  drawDial();
  void chrome.storage.local.set({ minutes });
}

function drag(event: PointerEvent) {
  if (state.session || !dial.hasPointerCapture(event.pointerId)) return;
  const box = dial.getBoundingClientRect();
  const x = event.clientX - box.left - box.width / 2;
  const y = event.clientY - box.top - box.height / 2;
  setMinutes(minutesAt(x, y, minutes));
}

dial.addEventListener("pointerdown", (event) => {
  dial.setPointerCapture(event.pointerId);
  drag(event);
});
dial.addEventListener("pointermove", drag);
dial.addEventListener("keydown", (event) => {
  const steps = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
  if (!steps || state.session) return;
  event.preventDefault();
  setMinutes(stepMinutes(minutes, steps));
});

$("start").onclick = () => void send({ type: "start", minutes });
$("stop").onclick = () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("block.html?quit") });
  window.close();
};
$<HTMLFormElement>("add").onsubmit = (event) => {
  event.preventDefault();
  if (!normaliseSite(input.value)) {
    $("hint").textContent = "That does not look like a site.";
    return;
  }
  void send({ type: "addSites", sites: [input.value] });
  input.value = "";
};

async function main() {
  const stored = await chrome.storage.local.get("minutes");
  if (typeof stored.minutes === "number") minutes = stepMinutes(stored.minutes, 0);
  state = await loadState();
  watch("state", (value) => {
    state = parseState(value);
    render();
  });
  render();
  setInterval(() => state.session && drawDial(), 500);
}

void main();
