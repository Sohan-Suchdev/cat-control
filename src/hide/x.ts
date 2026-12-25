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
          // The way into Explore stays: in a narrow window it is the way to search.
          hide: ['[data-testid="sidebarColumn"] section'],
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
