/* Instagram. A single reel someone sent still plays; the endless feed of them does not. */
import type { SiteRules } from "./types";

export const instagram: SiteRules = {
  name: "Instagram",
  hosts: ["instagram.com"],
  switches: [
    {
      id: "instagram-reels",
      label: "Reels",
      parts: [
        { hide: ['a[href="/reels/"]'] },
        { hide: ["main > *"], path: /^\/reels(\/|\?|$)/, note: "main" },
      ],
    },
    {
      id: "instagram-explore",
      label: "Explore",
      parts: [
        { hide: ['a[href="/explore/"]'] },
        { hide: ["main > *"], path: /^\/explore\/?(\?|$)/, note: "main" },
      ],
    },
  ],
};
