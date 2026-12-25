/* A tab has reached a blocked site: let it show for a moment, take its picture, then swap it for
   her room. Whatever goes wrong, the tab ends up on the block page and never stays on the site. */
import { blockedSite } from "../shared/blocklist";
import type { Arrival } from "../shared/messages";
import type { State, Visit } from "../shared/state";
import { loadState } from "../shared/storage";
import { judge, worthSnapshot } from "./judge";
import { scanPage } from "./scan";

const LOOK_EVERY_MS = 150;
const MAX_LETTERS = 2600;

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
    await new Promise((done) => setTimeout(done, LOOK_EVERY_MS));
  }
}

/** The page as a picture plus what is on it, or nothing if it cannot be had. */
async function picture(tabId: number, windowId: number, complete: boolean) {
  const [scan] = await chrome.scripting.executeScript({
    target: { tabId },
    func: scanPage,
    args: [MAX_LETTERS],
  });
  const bits = scan.result;
  if (!bits || !worthSnapshot(complete, bits.letters.length + bits.blocks.length)) return {};
  const snapshot = await chrome.tabs.captureVisibleTab(windowId, { format: "jpeg", quality: 85 });
  // If the tab was switched away mid-capture, the picture is of something else.
  const after = await chrome.tabs.get(tabId);
  return after.active && after.windowId === windowId ? { snapshot, bits } : {};
}

/** Replaces the page in the tab history, so Back does not walk into the site again. */
async function swap(tabId: number, url: string) {
  const to = `${chrome.runtime.getURL("block.html")}#${url}`;
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (next: string) => location.replace(next),
      args: [to],
    });
  } catch {
    // An error page refuses scripts.
    await chrome.tabs.update(tabId, { url: to });
  }
}

/** Keeps what the block page is to play, without the picture if that is too big to hold. */
async function keep(tabId: number, visit: Visit, shot: Partial<Arrival>, muted: boolean) {
  const bare: Waiting = { ...visit, muted };
  await chrome.storage.session
    .set({ [key(tabId)]: { ...bare, ...shot } })
    .catch(() => chrome.storage.session.set({ [key(tabId)]: bare }));
}

export async function intercept(tabId: number, draw: (url: string) => Promise<Visit | undefined>) {
  if (busy.has(tabId)) return;
  busy.add(tabId);
  let muted = false;
  try {
    const first = await look(tabId);
    const url = first.tab.url;
    if (!url || !first.blocked || !first.inSession) return;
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
        if (verdict === "snapshot") shot = await picture(tabId, tab.windowId, complete);
      } catch (error) {
        console.warn("No picture of the page:", error);
      }
    }

    const last = await look(tabId);
    if (!last.blocked || !last.inSession) return;
    await keep(tabId, visit, shot, muted);
    await swap(tabId, last.tab.url ?? url);
    muted = false; // Unmuted when the block page arrives.
  } catch (error) {
    console.warn("Could not finish blocking:", error);
  } finally {
    if (muted) await unmute(tabId);
    busy.delete(tabId);
  }
}

/** The block page has loaded: hand over what it is to play, and forget it. */
export async function collect(tabId: number): Promise<Arrival | null> {
  const found = (await chrome.storage.session.get(key(tabId)))[key(tabId)] as Waiting | undefined;
  if (!found) return null;
  await chrome.storage.session.remove(key(tabId));
  const { muted, ...arrival } = found;
  if (muted) await unmute(tabId);
  return arrival;
}

export const forget = (tabId: number) => void chrome.storage.session.remove(key(tabId));
