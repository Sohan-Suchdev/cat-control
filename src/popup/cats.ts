/* The cat picker, and the chosen one sitting beside the dial. */
import { followCat } from "../pet/follow";
import { catPicture, FACE, WHOLE } from "../pet/pictures";
import { CAT_IDS, CATS, chosenCat } from "../rory/cats";

const $ = (id: string) => document.getElementById(id) as HTMLElement;

function render() {
  const chosen = chosenCat();
  $("cats").replaceChildren(
    ...CAT_IDS.map((id) => {
      const button = document.createElement("button");
      button.type = "button";
      button.title = CATS[id].label;
      button.setAttribute("aria-label", CATS[id].label);
      button.setAttribute("aria-pressed", String(id === chosen));
      button.append(catPicture(id, FACE));
      button.onclick = () => void chrome.storage.local.set({ cat: id });
      return button;
    }),
  );
  $("cats").setAttribute("aria-label", `Cat: ${CATS[chosen].label}`);
  $("sitter").replaceChildren(catPicture(chosen, WHOLE));
}

export async function showCats() {
  await followCat(render);
  render();
}
