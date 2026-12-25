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
  if (state === before) return visit;

  // Visits and catches change the score, never what is blocked.
  const rulesChange = action.type !== "visit" && action.type !== "caught";
  // Rules first: by the time pages hear the session is over, its sites must load.
  if (rulesChange) await sync(state);
  await saveState(state);
  if (rulesChange && state.session) await redirectOpenTabs(state.sites);
  // Time ran out, whoever noticed it first: show the finish screen.
  if (action.type === "finish" && !action.early)
    await chrome.tabs.create({ url: chrome.runtime.getURL("block.html?done") });
  return visit;
}

const endIfDue = () => dispatch({ type: "finish", early: false });

/** After a restart or update: finish what ran out, restore what did not. */
async function reconcile() {
  await endIfDue();
  await sync(await loadState());
}

/** Chrome only adds her to pages loaded from now on, so put her on those already open. */
async function addToOpenTabs() {
  for (const tab of await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] }))
    if (tab.id !== undefined)
      // Some pages, such as the extension store, refuse scripts.
      void chrome.scripting
        .executeScript({ target: { tabId: tab.id }, files: ["content.js"] })
        .catch(() => {});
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
chrome.runtime.onInstalled.addListener(() => {
  void enqueue(reconcile);
  void addToOpenTabs();
});

chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  if (!url) return;
  void loadState().then((state) => {
    if (state.session && Date.now() < state.session.endsAt)
      redirectIfBlocked(tabId, url, state.sites);
  });
});
