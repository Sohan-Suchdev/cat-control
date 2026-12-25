/* YouTube. Search, subscriptions, playlists and the player are left alone. */
import type { SiteRules } from "./types";

const SHORTS_LINK = 'a[href^="/shorts/"]';

export const youtube: SiteRules = {
  name: "YouTube",
  hosts: ["youtube.com"],
  switches: [
    {
      id: "youtube-shorts",
      label: "Shorts",
      parts: [
        {
          hide: [
            "ytd-rich-shelf-renderer[is-shorts]",
            "ytd-reel-shelf-renderer",
            "grid-shelf-view-model:has(ytm-shorts-lockup-view-model)",
            'ytd-guide-entry-renderer:has(a[title="Shorts"])',
            'ytd-mini-guide-entry-renderer[aria-label="Shorts"]',
            'ytd-mini-guide-entry-renderer:has(a[title="Shorts"])',
            'yt-tab-shape[tab-title="Shorts"]',
            ...[
              "ytd-video-renderer",
              "ytd-grid-video-renderer",
              "ytd-rich-item-renderer",
              "ytd-compact-video-renderer",
              "yt-lockup-view-model",
              "ytd-guide-entry-renderer",
              "ytd-mini-guide-entry-renderer",
            ].map((tile) => `${tile}:has(${SHORTS_LINK})`),
          ],
        },
      ],
    },
    {
      id: "youtube-home",
      label: "Home recommendations",
      parts: [
        {
          hide: ['ytd-browse[page-subtype="home"] #primary'],
          note: 'ytd-browse[page-subtype="home"]',
        },
      ],
    },
    {
      id: "youtube-next",
      label: "Up next and end screens",
      parts: [
        {
          hide: [
            "ytd-watch-flexy #related",
            ".ytp-endscreen-content",
            ".ytp-fullscreen-grid",
            ".ytp-ce-element",
            ".ytp-autonav-endscreen-countdown-overlay",
          ],
        },
      ],
    },
    {
      id: "youtube-comments",
      label: "Comments",
      parts: [{ hide: ["ytd-watch-flexy ytd-comments"] }],
    },
  ],
};
