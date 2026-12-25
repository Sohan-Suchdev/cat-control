/* Handles on the block page's parts, and small ways of writing on it. */
export const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;

export function say(title: string, sub: string) {
  $("title").textContent = title;
  $("sub").textContent = sub;
}

/** Replaces the buttons under the text. The first is the primary one. */
export function choices(...options: [label: string, run: () => void][]) {
  const actions = $("actions");
  const hadFocus = actions.contains(document.activeElement);
  actions.replaceChildren(
    ...options.map(([label, run], i) => {
      const button = document.createElement("button");
      button.textContent = label;
      button.className = i === 0 ? "primary" : "";
      button.onclick = run;
      return button;
    }),
  );
  // Keeps the keyboard where it was, on the safe choice, without grabbing it from elsewhere.
  if (hadFocus) actions.querySelector("button")?.focus();
}

/** Leaves the block page: back to what came before, or a fresh tab. */
export function goBack() {
  if (location.search !== "?tab" && history.length > 1) history.back();
  else void chrome.tabs.update({ url: "chrome://newtab" });
}

export async function closeThisTab() {
  const tab = await chrome.tabs.getCurrent();
  if (tab?.id === undefined) return;
  const others = await chrome.tabs.query({ windowId: tab.windowId });
  // Closing the only tab would close the whole window.
  if (others.length === 1) await chrome.tabs.create({ windowId: tab.windowId });
  await chrome.tabs.remove(tab.id);
}
