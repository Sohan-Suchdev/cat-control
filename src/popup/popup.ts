import { send } from "../shared/messages";
import { parseState, type State } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { countdown, describeResult } from "../shared/text";
import { currentSite, onAdd, renderList } from "./list";
import { MAX_MINUTES, MIN_MINUTES, minutesAt, stepMinutes } from "./dial";

const $ = <T extends Element = HTMLElement>(id: string) =>
  document.getElementById(id) as unknown as T;
const dial = $<SVGSVGElement>("dial");

let state: State;
let minutes = 25;
let here: string | undefined;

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
  const { session, result } = state;
  $("start").hidden = Boolean(session);
  $("stop").hidden = !session;
  $("result").hidden = Boolean(session) || !result;
  if (result) $("result").textContent = `Last session. ${describeResult(result)}`;
  renderList(state, here);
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
onAdd(() => state.sites);

async function main() {
  const stored = await chrome.storage.local.get("minutes");
  if (typeof stored.minutes === "number") minutes = stepMinutes(stored.minutes, 0);
  state = await loadState();
  here = await currentSite();
  watch("state", (value) => {
    state = parseState(value);
    render();
  });
  render();
  setInterval(() => state.session && drawDial(), 500);
}

void main();
