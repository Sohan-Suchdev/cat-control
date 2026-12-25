/* Which parts of a page to take away, given what is switched on and whether a session is running. */
import { HIDDEN_NOTE } from "../shared/dialogue";
import { instagram } from "./instagram";
import { reddit } from "./reddit";
import type { Switch } from "./types";
import { x } from "./x";
import { youtube } from "./youtube";

export const SITES = [youtube, instagram, x, reddit];

export interface Hide {
  /** Switch ids. */
  on: string[];
  /** Otherwise only during sessions. */
  always: boolean;
}

export function parseHide(value: unknown): Hide {
  const { on, always } = (typeof value === "object" && value ? value : {}) as Partial<
    Record<keyof Hide, unknown>
  >;
  const known = SITES.flatMap((site) => site.switches.map((s) => s.id));
  return {
    on: Array.isArray(on) ? known.filter((id) => on.includes(id)) : [],
    always: always === true,
  };
}

const onHost = (url: URL, host: string) =>
  url.hostname === host || url.hostname.endsWith(`.${host}`);

/** The switches in force on this page. */
export function activeSwitches(href: string, { on, always }: Hide, inSession: boolean): Switch[] {
  if (!always && !inSession) return [];
  const url = new URL(href);
  return SITES.filter((site) => site.hosts.some((host) => onHost(url, host)))
    .flatMap((site) => site.switches)
    .filter((s) => on.includes(s.id));
}

/** One rule per selector, so that one a browser rejects cannot take the others with it. */
export function activeCss(href: string, hide: Hide, inSession: boolean) {
  const { pathname, search } = new URL(href);
  const parts = activeSwitches(href, hide, inSession)
    .flatMap((s) => s.parts)
    .filter((part) => !part.path || part.path.test(pathname + search));
  return parts
    .flatMap((part) => [
      ...part.hide.map((selector) => `${selector} { display: none !important; }`),
      ...(part.note
        ? [
            `${part.note}::before { content: ${JSON.stringify(HIDDEN_NOTE)}; display: block; width: 100%; padding: 64px 16px; text-align: center; font: 16px system-ui, sans-serif; opacity: 0.7; }`,
          ]
        : []),
    ])
    .join("\n");
}

/** The ordinary watch page for a Shorts address. */
export function shortsAsWatch(href: string) {
  const url = new URL(href);
  const id = /^\/shorts\/([\w-]+)/.exec(url.pathname)?.[1];
  return id && onHost(url, "youtube.com") ? `${url.origin}/watch?v=${id}` : null;
}
