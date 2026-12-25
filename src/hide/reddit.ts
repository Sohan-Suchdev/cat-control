/* Reddit. The home, popular and all feeds go; subreddits and posts stay. */
import type { SiteRules } from "./types";

const FEEDS = /^\/((best|hot|new|top|rising)\/?|r\/(popular|all)(\/[a-z]*\/?)?)?(\?.*)?$/;

export const reddit: SiteRules = {
  name: "Reddit",
  hosts: ["reddit.com"],
  switches: [
    {
      id: "reddit-feed",
      label: "Home and popular feeds",
      parts: [
        // New Reddit, then old.
        { hide: ["shreddit-feed"], path: FEEDS, note: "#main-content" },
        { hide: ["#siteTable"], path: FEEDS, note: 'body > .content[role="main"]' },
      ],
    },
  ],
};
