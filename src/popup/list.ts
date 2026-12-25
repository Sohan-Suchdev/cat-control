/* The block list in the popup: quick packs, this site, and whatever was typed in. */
import { blockedSite, normaliseSite } from "../shared/blocklist";
import { send } from "../shared/messages";
import { type Chip, countSites, isOn, ownSites, PACKS } from "../shared/packs";
import type { State } from "../shared/state";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

const add = (sites: string[]) => void send({ type: "addSites", sites });
const remove = (sites: string[]) => void send({ type: "removeSites", sites });

function button(text: string, onClick: () => void, pressed?: boolean) {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = text;
  element.onclick = onClick;
  if (pressed !== undefined) element.setAttribute("aria-pressed", String(pressed));
  return element;
}

/** One pack: its heading with Block all or Clear, and a chip per site. */
function pack(name: string, chips: Chip[], { sites, session }: State) {
  const domains = chips.flatMap((c) => c.domains);
  const all = chips.every((c) => isOn(c, sites));
  const heading = document.createElement("h3");
  const every = button(all ? "Clear" : "Block all", () => (all ? remove : add)(domains));
  // Mid-session nothing comes off.
  every.disabled = Boolean(session) && all;
  heading.append(name, every);

  const row = document.createElement("div");
  row.className = "chips";
  for (const chip of chips) {
    const on = isOn(chip, sites);
    const toggle = button(chip.name, () => (on ? remove : add)(chip.domains), on);
    toggle.disabled = Boolean(session) && on;
    row.append(toggle);
  }
  return [heading, row];
}

export function renderList(state: State, here: string | undefined) {
  const { sites, session } = state;
  $("hint").textContent = session
    ? "You can add sites, but not remove them."
    : sites.length
      ? "Tap what tempts you. She will handle the rest."
      : "Add a site to give her something to guard.";

  const current = $<HTMLButtonElement>("here");
  const covering = here ? blockedSite(`https://${here}`, sites) : undefined;
  current.hidden = !here;
  current.textContent = `${covering ? "Blocked" : "Block this site"}: ${here}`;
  current.disabled = Boolean(covering);
  current.onclick = () => here && add([here]);

  $("mine").replaceChildren(
    ...ownSites(sites).map((site) => {
      const chip = button(session ? site : `${site}  ×`, () => remove([site]), true);
      chip.disabled = Boolean(session);
      if (!session) chip.setAttribute("aria-label", `Remove ${site}`);
      return chip;
    }),
  );
  $("packs").replaceChildren(
    ...Object.entries(PACKS).flatMap(([name, chips]) => pack(name, chips, state)),
  );
  const count = countSites(sites);
  $("count").textContent = `${count} ${count === 1 ? "site" : "sites"} blocked during sessions`;
}

/** Typed addresses are cleaned to a plain site name before they are added. */
export function onAdd(sites: () => string[]) {
  const input = $<HTMLInputElement>("site");
  $<HTMLFormElement>("add").onsubmit = (event) => {
    event.preventDefault();
    const site = normaliseSite(input.value);
    const problem = !site
      ? "That does not look like a website."
      : sites().includes(site)
        ? "Already on the list."
        : "";
    $("oops").textContent = problem;
    if (problem || !site) return;
    add([site]);
    input.value = "";
  };
}

/** The site in the tab behind the popup, if it is a web page. */
export async function currentSite() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.url?.startsWith("http") ? normaliseSite(tab.url) : undefined;
}
