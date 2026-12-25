import { isSessionLength, parseDuration } from "../shared/duration";
import { send } from "../shared/messages";
import { parseState, type State } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { countdown, describeResult, describeStreak, typedLength } from "../shared/text";
import { parseHistory, streaks } from "../shared/history";
import { showCats } from "./cats";
import { showHide } from "./hide";
import { showThemes } from "./theme";
import { currentSite, onAdd, renderList } from "./list";
import { MAX_MINUTES, MIN_MINUTES, minutesAt, stepMinutes } from "./dial";

const $ = <T extends Element = HTMLElement>(id: string) =>
  document.getElementById(id) as unknown as T;
const dial = $<SVGSVGElement>("dial");
const time = $<HTMLInputElement>("time");
const BAD_LENGTH = "Try 90, 1h 30m or 1:30: from 1 minute to 12 hours.";

let state: State;
let minutes = 25;
let here: string | undefined;
/** Something has been typed in the middle of the dial and not yet read. */
let typed = false;

/** The dial sets the length before a session and counts down during one. */
function drawDial() {
  const { session } = state;
  const left = session ? Math.max(0, session.endsAt - Date.now()) : 0;
  const fraction = session
    ? left / (session.endsAt - session.startedAt)
    : Math.min(1, minutes / MAX_MINUTES);
  $("arc").style.strokeDashoffset = String(100 * (1 - fraction));
  const angle = fraction * Math.PI * 2;
  $("handle").setAttribute("cx", String(85 + 70 * Math.sin(angle)));
  $("handle").setAttribute("cy", String(85 - 70 * Math.cos(angle)));
  $("handle").style.display = session ? "none" : "";
  time.value = session ? countdown(left) : typedLength(minutes);
  time.readOnly = Boolean(session);
  time.classList.toggle("long", time.value.length > 6);
  $("unit").textContent = session ? "to go" : minutes < 60 ? "minutes" : "hours";
  dial.setAttribute("aria-valuemin", String(MIN_MINUTES));
  dial.setAttribute("aria-valuemax", String(Math.max(MAX_MINUTES, minutes)));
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
  void showStreak();
}

function complain(problem: string) {
  $("badtime").textContent = problem;
  time.setAttribute("aria-invalid", String(Boolean(problem)));
}

async function showStreak() {
  const { history } = await chrome.storage.local.get("history");
  const { current } = streaks(parseHistory(history), Date.now());
  $("streak").textContent = describeStreak(current);
}

function setMinutes(value: number) {
  minutes = value;
  typed = false;
  complain("");
  drawDial();
  void chrome.storage.local.set({ minutes });
}

/** Takes the typed length, if there is one waiting. False if it makes no sense. */
function readTyped() {
  if (!typed || state.session) return true;
  const value = parseDuration(time.value);
  if (value === null) complain(BAD_LENGTH);
  else setMinutes(value);
  return value !== null;
}

time.addEventListener("focus", () => time.select());
time.addEventListener("input", () => (typed = true));
time.addEventListener("change", readTyped);
time.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && readTyped()) time.blur();
});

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

$("start").onclick = () => {
  if (readTyped()) void send({ type: "start", minutes });
};
$("stop").onclick = () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("block.html?quit") });
  window.close();
};
$("stats").onclick = () => {
  void chrome.tabs.create({ url: chrome.runtime.getURL("stats.html") });
  window.close();
};
onAdd(() => state.sites);

async function main() {
  await showThemes();
  await showCats();
  await showHide();
  const stored = await chrome.storage.local.get("minutes");
  if (typeof stored.minutes === "number" && isSessionLength(stored.minutes))
    minutes = stored.minutes;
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
