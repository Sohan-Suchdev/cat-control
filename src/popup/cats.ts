/* The cat picker, and the chosen one sitting beside the dial. */
import { followCat } from "../pet/follow";
import { catName, followName } from "../pet/followName";
import { NAME_LENGTH, parseName } from "../shared/name";
import { catPicture, FACE, WHOLE } from "../pet/pictures";
import { CAT_IDS, CATS, chosenCat } from "../rory/cats";

const $ = (id: string) => document.getElementById(id) as HTMLElement;

/** The buttons are made once, so a choice does not take the keyboard's place away. */
function build() {
  $("cats").replaceChildren(
    ...CAT_IDS.map((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.title = CATS[id].label;
      button.setAttribute("aria-label", CATS[id].label);
      button.append(catPicture(id, FACE));
      button.onclick = () => void chrome.storage.local.set({ cat: id });
      return button;
    }),
  );
}

function render() {
  const chosen = chosenCat();
  CAT_IDS.forEach((id, i) =>
    $("cats").children[i].setAttribute("aria-pressed", String(id === chosen)),
  );
  $("cats").setAttribute("aria-label", `Cat: ${CATS[chosen].label}`);
  $("sitter").replaceChildren(catPicture(chosen, WHOLE));
}

/** The box shows her name, or stays empty behind "Rory" when she has no other. */
function nameBox() {
  const input = $("name") as HTMLInputElement;
  input.maxLength = NAME_LENGTH * 2;
  const show = () => (input.value = catName() === parseName("") ? "" : catName());
  // Saved as typed, since closing the popup gives no other chance; tidied on leaving the box.
  input.oninput = () => void chrome.storage.local.set({ name: parseName(input.value) });
  input.onchange = show;
  return show;
}

export async function showCats() {
  const show = nameBox();
  await followName(() => {
    if (document.activeElement !== $("name")) show();
  });
  show();
  build();
  await followCat(render);
  render();
}
