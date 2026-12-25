/* Leaving the block page. */

/** Back to what came before, or a fresh tab. */
export function goBack() {
  if (history.length > 1) history.back();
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
