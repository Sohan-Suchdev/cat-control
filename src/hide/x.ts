/* X. The For you tab goes, Following is chosen in its place, and the trends go from the side. */
import type { SiteRules } from "./types";

const HOME = /^\/home/;
const PRIMARY = '[data-testid="primaryColumn"]';

export const x: SiteRules = {
  name: "X",
  hosts: ["x.com", "twitter.com"],
  switches: [
    {
      id: "x-trends",
      label: "For you and trending",
      parts: [
        {
          hide: ['[data-testid="sidebarColumn"] section', 'a[href="/explore"]'],
        },
        { hide: [`${PRIMARY} section`], path: /^\/explore/, note: PRIMARY },
        {
          hide: [`${PRIMARY} [role="tablist"] > [role="presentation"]:first-child`],
          path: HOME,
        },
      ],
      preferSecondTab: { tabs: `${PRIMARY} [role="tablist"] [role="tab"]`, path: HOME },
    },
  ],
};
