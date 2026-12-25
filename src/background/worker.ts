/* The one place the state is changed. It may be shut down at any time, so nothing lives in memory. */
import { type Action, apply, type State, type Visit } from "../shared/state";
import { loadState, saveState } from "../shared/storage";
import { redirectIfBlocked, redirectOpenTabs, setRules } from "./blocking";

const ALARM = "session-end";

/* Changes are queued so two tabs cannot overwrite each other's. */
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task);
  queue = next.catch(console.error);
  return next;
}

/** Brings the rules and the alarm into line with the state. */
async function sync(state: State) {
  await setRules(state.session ? state.sites : []);
  if (state.session) await chrome.alarms.create(ALARM, { when: state.session.endsAt });
  else await chrome.alarms.clear(ALARM);
}

async function dispatch(action: Action): Promise<Visit | undefined> {
  const before = await loadState();
  const { state, visit } = apply(before, action, Date.now());
  if (state !== before) {
    // Rules first: by the time pages hear the session is over, its sites must load.
    await sync(state);
    await saveState(state);
    if (state.session && action.type !== "visit" && action.type !== "caught")
      await redirectOpenTabs(state.sites);
  }
  return visit;
}

async function endIfDue() {
  const before = await loadState();
  await dispatch({ type: "finish", early: false });
  if (before.session && !(await loadState()).session)
    await chrome.tabs.create({ url: chrome.runtime.getURL("block.html?done") });
}

/** After a restart or update: finish what ran out, restore what did not. */
async function reconcile() {
  await endIfDue();
  await sync(await loadState());
}

chrome.runtime.onMessage.addListener((action: Action, sender, respond) => {
  // Only our own pages may change things, never a script running in a web page.
  if (!sender.url?.startsWith(chrome.runtime.getURL(""))) return false;
  void enqueue(() => dispatch(action)).then(respond);
  return true;
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) void enqueue(endIfDue);
});
chrome.runtime.onStartup.addListener(() => void enqueue(reconcile));
chrome.runtime.onInstalled.addListener(() => void enqueue(reconcile));

chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  if (!url) return;
  void loadState().then((state) => {
    if (state.session && Date.now() < state.session.endsAt)
      redirectIfBlocked(tabId, url, state.sites);
  });
});
