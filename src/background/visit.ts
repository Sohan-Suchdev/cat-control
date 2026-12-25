/* A tab has reached a blocked site: let it show for a moment, take its picture, then swap it for
   her room. Whatever goes wrong, the tab ends up on the block page and never stays on the site. */
import { blockedSite } from "../shared/blocklist";
import type { Arrival } from "../shared/messages";
import type { State, Visit } from "../shared/state";
import { loadState } from "../shared/storage";
import { judge, worthSnapshot } from "./judge";
import { scanPage, showPet } from "./scan";

const LOOK_EVERY_MS = 150;
const MAX_LETTERS = 2600;
/** The longest taking the picture, or leaving the page, may hold things up. */
const PICTURE_MS = 2500;
const LEAVE_MS = 10_000;

/** Kept in session storage, which is memory only, until the block page asks for it. */
interface Waiting extends Arrival {
  /** Set if we muted the tab and must unmute it. */
  muted: boolean;
}

const key = (tabId: number) => `visit:${tabId}`;
const busy = new Set<number>();

const running = (state: State) => Boolean(state.session && Date.now() < state.session.endsAt);

const look = async (tabId: number) => {
  const [tab, state] = await Promise.all([chrome.tabs.get(tabId), loadState()]);
  const blocked = Boolean(tab.url && blockedSite(tab.url, state.sites));
  return { tab, blocked, inSession: running(state) };
};

const unmute = (tabId: number) => chrome.tabs.update(tabId, { muted: false }).catch(() => {});

/** Waits for the page to be ready to picture. */
async function watchLoad(tabId: number) {
  const from = Date.now();
  for (;;) {
    const { tab, blocked, inSession } = await look(tabId);
    const complete = tab.status === "complete";
    const elapsed = Date.now() - from;
    const verdict = judge({ elapsed, complete, active: tab.active, blocked, inSession });
    if (verdict !== "wait") return { verdict, tab, complete };
    await pause(LOOK_EVERY_MS);
  }
}

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The page as a picture plus what is on it, or nothing if it cannot be had. */
async function picture(tabId: number, windowId: number, complete: boolean) {
  // At once: a stalled page would otherwise hold the script back until it finished.
  const target = { target: { tabId }, injectImmediately: true };
  try {
    const [scan] = await chrome.scripting.executeScript({
      ...target,
      func: scanPage,
      args: [MAX_LETTERS],
    });
    const bits = scan.result;
    if (!bits || !worthSnapshot(complete, bits.letters.length + bits.blocks.length)) return {};
    const snapshot = await chrome.tabs.captureVisibleTab(windowId, { format: "jpeg", quality: 85 });
    // If the tab was switched away mid-capture, the picture is of something else.
    const after = await chrome.tabs.get(tabId);
    return after.active && after.windowId === windowId ? { snapshot, bits } : {};
  } finally {
    void chrome.scripting.executeScript({ ...target, func: showPet }).catch(() => {});
  }
}

/** A page may ask "Leave site?" before it goes, and staying would leave it open. One only just
    opened has nothing to lose, so empty it: that drops every listener it has. */
const silence = (tabId: number) =>
  chrome.scripting.executeScript({
    target: { tabId },
    world: "MAIN",
    injectImmediately: true,
    func: () => {
      document.open();
      document.close();
    },
  });

/** Replaces the page in the tab history, so Back does not walk into the site again. */
async function swap(tabId: number, url: string, fresh: boolean) {
  const to = `${chrome.runtime.getURL("block.html")}#${url}`;
  try {
    // A tab that was already open may hold a draft, so it keeps its own warning.
    if (fresh) await silence(tabId);
    await chrome.scripting.executeScript({
      target: { tabId },
      injectImmediately: true,
      func: (next: string) => location.replace(next),
      args: [to],
    });
  } catch {
    // An error page refuses scripts.
    await chrome.tabs.update(tabId, { url: to });
  }
}

/** Whether the tab got to the block page. It does not if the person chose to stay. */
async function arrived(tabId: number) {
  const ours = chrome.runtime.getURL("block.html");
  for (const from = Date.now(); Date.now() - from < LEAVE_MS; await pause(LOOK_EVERY_MS)) {
    const tab = await chrome.tabs.get(tabId);
    if (tab.url?.startsWith(ours)) return true;
  }
  return false;
}

/** Keeps what the block page is to play, without the picture if that is too big to hold. */
async function keep(tabId: number, visit: Visit, shot: Partial<Arrival>, muted: boolean) {
  const bare: Waiting = { ...visit, muted };
  await chrome.storage.session
    .set({ [key(tabId)]: { ...bare, ...shot } })
    .catch(() => chrome.storage.session.set({ [key(tabId)]: bare }));
}

const waiting = async (tabId: number) =>
  (await chrome.storage.session.get(key(tabId)))[key(tabId)] as Waiting | undefined;

/** `fresh` is true for a page just navigated to, false for one already open. */
export async function intercept(
  tabId: number,
  fresh: boolean,
  draw: (url: string) => Promise<Visit | undefined>,
) {
  if (busy.has(tabId)) return;
  busy.add(tabId);
  let muted = false;
  try {
    const first = await look(tabId);
    const url = first.tab.url;
    if (!url || !first.blocked || !first.inSession) return;
    // We may have muted this tab a moment ago and not yet heard back from its block page.
    muted = Boolean((await waiting(tabId))?.muted);
    const visit = await draw(url);
    if (!visit) return;

    let shot: Partial<Arrival> = {};
    // The grab needs no picture: she goes for the cursor at once.
    if (visit.move !== "grab" && first.tab.active) {
      try {
        if (!first.tab.mutedInfo?.muted) {
          await chrome.tabs.update(tabId, { muted: true });
          muted = true;
        }
        const { verdict, tab, complete } = await watchLoad(tabId);
        if (verdict === "snapshot")
          shot = await Promise.race([
            picture(tabId, tab.windowId, complete),
            pause(PICTURE_MS).then(() => ({})),
          ]);
      } catch (error) {
        console.warn("No picture of the page:", error);
      }
    }

    const last = await look(tabId);
    if (!last.blocked || !last.inSession) return;
    await keep(tabId, visit, shot, muted);
    await swap(tabId, last.tab.url ?? url, fresh);
    if (await arrived(tabId)) muted = false; // Unmuted when the block page collects.
  } catch (error) {
    // A tab closed part way through is not a failure.
    if (!String(error).includes("No tab with id"))
      console.warn("Could not finish blocking:", error);
  } finally {
    if (muted) await unmute(tabId);
    busy.delete(tabId);
  }
}

/** The block page has loaded: hand over what it is to play, and forget it. */
export async function collect(tabId: number): Promise<Arrival | null> {
  const found = await waiting(tabId);
  if (!found) return null;
  await chrome.storage.session.remove(key(tabId));
  const { muted, ...arrival } = found;
  if (muted) await unmute(tabId);
  return arrival;
}

export const forget = (tabId: number) => void chrome.storage.session.remove(key(tabId));
