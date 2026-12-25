/* How it has been going: streaks, the last week, and what tempted them most. */
import { followCat } from "../pet/follow";
import { catName, followName } from "../pet/followName";
import { followTheme } from "../pet/followTheme";
import { catPicture, WHOLE } from "../pet/pictures";
import { chosenCat } from "../rory/cats";
import type { Request } from "../shared/messages";
import { parseHistory, streaks, topSites, totals, week } from "../shared/history";
import { watch } from "../shared/storage";
import { longTime } from "../shared/text";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

function element(tag: string, text = "", className = "") {
  const made = document.createElement(tag);
  made.textContent = text;
  made.className = className;
  return made;
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

async function render() {
  const history = parseHistory((await chrome.storage.local.get("history")).history);
  const now = Date.now();
  const empty = !Object.keys(history).length;
  document.title = `${catName()}'s notebook`;
  $("title").textContent = `${catName()}'s notebook`;
  $("sitter").replaceChildren(catPicture(chosenCat(), WHOLE));
  $("empty").hidden = !empty;
  $("stats").hidden = empty;
  if (empty) return;

  const { current, best } = streaks(history, now);
  $("current").textContent = days(current);
  $("best").textContent = days(best);

  const lastSeven = week(history, now);
  const most = Math.max(1, ...lastSeven.map((d) => d.minutes));
  $("week").replaceChildren(
    ...lastSeven.map(({ time, minutes }) => {
      const date = new Date(time);
      const long = date.toLocaleDateString("en-GB", { weekday: "long" });
      // Read out as one sentence; the picture of it is hidden from screen readers.
      const item = element("li");
      item.append(element("span", `${long}: ${minutes} minutes focused`, "spoken"));
      const bar = element("span", "", "bar");
      bar.style.height = `${(minutes / most) * 100}%`;
      const track = element("span", "", "track");
      track.append(bar);
      const seen = [
        element("span", minutes ? String(minutes) : "", "value"),
        track,
        element("span", date.toLocaleDateString("en-GB", { weekday: "short" })),
      ];
      for (const part of seen) part.setAttribute("aria-hidden", "true");
      item.append(...seen);
      return item;
    }),
  );

  const sites = topSites(history, 5);
  $("sites").replaceChildren(
    ...sites.map(([site, n]) => {
      const item = element("li");
      item.append(element("span", site), element("b", `${n} ${n === 1 ? "visit" : "visits"}`));
      return item;
    }),
  );
  $("clean").hidden = sites.length > 0;

  const all = totals(history);
  const rows: [string, string][] = [
    ["Time focused", longTime(all.minutes)],
    ["Sessions finished", String(all.finished)],
    ["Sessions ended early", String(all.early)],
    ["Blocked visits", String(all.visits)],
    ["Cursors caught", String(all.caught)],
  ];
  $("totals").replaceChildren(
    ...rows.flatMap(([label, value]) => [element("dt", label), element("dd", value)]),
  );
}

function ask(asking: boolean) {
  $("clear").hidden = asking;
  $("confirm").hidden = !asking;
  // The safe answer gets the keyboard.
  $(asking ? "keep" : "clear").focus();
}

$("clear").onclick = () => ask(true);
$("keep").onclick = () => ask(false);
$("yes").onclick = async () => {
  await chrome.runtime.sendMessage({ type: "clearHistory" } satisfies Request);
  ask(false);
};

async function main() {
  const again = () => void render();
  await followTheme();
  await followCat(again);
  await followName(again);
  watch("history", again);
  await render();
}

void main();
