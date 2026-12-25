/* Sends blocked sites to our page: a network rule so they never load, plus a sweep of tabs. */
import { blockedSite } from "../shared/blocklist";

const RULE_ID = 1;
const BLOCK_PAGE = chrome.runtime.getURL("block.html");

export async function setRules(sites: string[]) {
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: [RULE_ID],
    addRules: sites.length
      ? [
          {
            id: RULE_ID,
            condition: {
              regexFilter: "^https?://.*",
              requestDomains: sites,
              resourceTypes: ["main_frame" as chrome.declarativeNetRequest.ResourceType],
            },
            action: {
              type: "redirect" as chrome.declarativeNetRequest.RuleActionType,
              redirect: { regexSubstitution: `${BLOCK_PAGE}#\\0` },
            },
          },
        ]
      : [],
  });
}

/** For what the rule cannot see: tabs already open and in-page navigation. */
export function redirectIfBlocked(tabId: number, url: string, sites: string[]) {
  // "?tab" tells the page there is nothing sensible to go back to.
  if (blockedSite(url, sites))
    void chrome.tabs.update(tabId, { url: `${BLOCK_PAGE}?tab#${url}` }).catch(() => {});
}

export async function redirectOpenTabs(sites: string[]) {
  for (const tab of await chrome.tabs.query({}))
    if (tab.id !== undefined && tab.url) redirectIfBlocked(tab.id, tab.url, sites);
}
