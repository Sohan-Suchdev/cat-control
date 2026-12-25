/* One row that opens to a switch for each distracting part, and when they apply. */
import { type Hide, parseHide, SITES } from "../hide/rules";
import { watch } from "../shared/storage";

const $ = (id: string) => document.getElementById(id) as HTMLElement;

let hide: Hide = parseHide(undefined);
const save = (next: Hide) => void chrome.storage.local.set({ hide: next });

function choice(type: "checkbox" | "radio", text: string, onChange: (on: boolean) => void) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  input.type = type;
  input.name = type === "radio" ? "when" : "";
  input.onchange = () => onChange(input.checked);
  label.append(input, text);
  return { label, input };
}

/** Built once, so that ticking a box does not move the keyboard. */
export async function showHide() {
  const switches = SITES.flatMap((site) => {
    const heading = document.createElement("h3");
    heading.textContent = site.name;
    return [
      heading,
      ...site.switches.map(({ id, label }) => {
        const row = choice("checkbox", label, (on) =>
          save({ ...hide, on: on ? [...hide.on, id] : hide.on.filter((other) => other !== id) }),
        );
        row.input.dataset.id = id;
        return row.label;
      }),
    ];
  });
  const during = choice("radio", "During sessions", () => save({ ...hide, always: false }));
  const always = choice("radio", "Always", () => save({ ...hide, always: true }));
  $("when").append(during.label, always.label);
  $("switches").replaceChildren(...switches);

  const render = (value: unknown) => {
    hide = parseHide(value);
    during.input.checked = !hide.always;
    always.input.checked = hide.always;
    for (const input of $("switches").querySelectorAll("input"))
      input.checked = hide.on.includes(input.dataset.id ?? "");
    $("hidden-count").textContent = hide.on.length ? `${hide.on.length} on` : "off";
  };
  render((await chrome.storage.local.get("hide")).hide);
  watch("hide", render);
}
