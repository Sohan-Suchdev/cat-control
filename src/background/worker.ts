/* The one place the state is changed. It may be shut down at any time, so nothing lives in memory. */
import { parseHistory, record } from "../shared/history";
import type { Request } from "../shared/messages";
import { type Action, apply, type State, type Visit } from "../shared/state";
import { loadState } from "../shared/storage";
import { collect, forget, intercept } from "./visit";

const ALARM = "session-end";
const WEB = { url: ["http://*/*", "https://*/*"] };

/* Changes are queued so two tabs cannot overwrite each other's. */
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task);
  queue = next.catch(console.error);
  return next;
}

/** Keeps the alarm in line with the state. */
async function sync({ session }: State) {
  if (session) await chrome.alarms.create(ALARM, { when: session.endsAt });
  else await chrome.alarms.clear(ALARM);
}

/** Deals with a tab that may be on a blocked site. `counts` is false for one already open. */
const check = (tabId: number, counts: boolean) =>
  intercept(tabId, counts, (url) => enqueue(() => dispatch({ type: "visit", url, counts })));

/** Sends away every tab already sitting on a blocked site. */
async function sweep() {
  for (const tab of await chrome.tabs.query(WEB))
    if (tab.id !== undefined) void check(tab.id, false);
}

async function dispatch(action: Action): Promise<Visit | undefined> {
  const before = await loadState();
  const now = Date.now();
  const { state, visit } = apply(before, action, now);
  if (state === before) return visit;

  // Visits, catches and hints change the score, never what is blocked.
  const rulesChange = !["visit", "caught", "hint"].includes(action.type);
  if (rulesChange) await sync(state);
  // Written together, so whoever sees the state change finds the history already there.
  const stored = parseHistory((await chrome.storage.local.get("history")).history);
  await chrome.storage.local.set({ state, history: record(stored, action, before, visit, now) });
  if (rulesChange && state.session) void sweep();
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
  void sweep();
}

/** Chrome only adds her to pages loaded from now on, so put her on those already open. */
async function addToOpenTabs() {
  // Each script of hers, on the pages the manifest gives it.
  for (const { matches, js } of chrome.runtime.getManifest().content_scripts ?? [])
    for (const tab of await chrome.tabs.query({ url: matches }))
      if (tab.id !== undefined)
        // Some pages, such as the extension store, refuse scripts.
        void chrome.scripting
          .executeScript({ target: { tabId: tab.id }, files: js! })
          .catch(() => {});
}

chrome.runtime.onMessage.addListener((request: Request, sender, respond) => {
  // Only our own pages may change things, never a script running in a web page.
  if (!sender.url?.startsWith(chrome.runtime.getURL(""))) return false;
  if (request.type === "arrive") {
    const tabId = sender.tab?.id;
    if (tabId === undefined) return false;
    void collect(tabId).then(respond);
  } else if (request.type === "clearHistory") {
    // In the queue, so a change already under way cannot write the old history back.
    void enqueue(() => chrome.storage.local.remove(["history", "remembered"])).then(respond);
  } else void enqueue(() => dispatch(request)).then(respond);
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
  if (url?.startsWith("http")) void check(tabId, true);
});
chrome.tabs.onRemoved.addListener(forget);
