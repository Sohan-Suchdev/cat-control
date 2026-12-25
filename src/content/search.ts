/* Which fields are search boxes, and whether a blocked site has been typed into one.
   What is typed is looked at once and never kept. */
import { siteName } from "../shared/blocklist";

export interface FieldTraits {
  tag: string;
  type: string;
  role: string;
  name: string;
  /** Id, placeholder and label, which is where sites tend to say "search". */
  hints: string;
  autocomplete: string;
}

const PRIVATE = /pass|e-?mail|card|cvv|cvc|iban|account|user|login|phone/i;

export function isSearchField({ tag, type, role, name, hints, autocomplete }: FieldTraits) {
  if (PRIVATE.test(`${name} ${hints}`) || /cc-|password|email|username/.test(autocomplete))
    return false;
  const named = name === "q" || name === "search_query";
  // Text areas are for writing in, unless one is plainly a search box (as Google's is).
  if (tag === "textarea") return name === "q" || role === "searchbox";
  if (tag !== "input" || !["search", "text", ""].includes(type)) return false;
  return type === "search" || role === "searchbox" || named || /search/i.test(`${name} ${hints}`);
}

export function findMention(value: string, sites: string[]) {
  for (const site of sites) {
    const name = siteName(site);
    // The bare name only stands for the whole site: blocking mail.google.com is not blocking google.
    const short = name.length >= 3 && site.startsWith(`${name}.`);
    const words = (short ? [site, name] : [site]).map((w) => w.replace(/\./g, "\\."));
    const found = new RegExp(`(?<![\\w-])(${words.join("|")})(?![\\w-])`, "i").exec(value);
    if (found) return { site, start: found.index, end: found.index + found[0].length };
  }
  return undefined;
}

export function traitsOf(element: HTMLElement): FieldTraits {
  const attribute = (name: string) => element.getAttribute(name) ?? "";
  const labels =
    element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
      ? [...(element.labels ?? [])].map((label) => label.textContent)
      : [];
  return {
    tag: element.tagName.toLowerCase(),
    type: element instanceof HTMLInputElement ? element.type : attribute("type"),
    role: attribute("role"),
    name: attribute("name"),
    hints: [...["id", "placeholder", "aria-label", "title"].map(attribute), ...labels].join(" "),
    autocomplete: attribute("autocomplete"),
  };
}
