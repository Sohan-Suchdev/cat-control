/* Pictures of Rory and her friends for the puzzle pieces. */
import { catPicture, FACE, WHOLE } from "../../pet/pictures";
import { CAT_IDS, chosenCat } from "../../rory/cats";

/** A face in every coat, the chosen cat's first. */
export function heads() {
  const start = CAT_IDS.indexOf(chosenCat());
  const order = [...CAT_IDS.slice(start), ...CAT_IDS.slice(0, start)];
  return order.map((id) => catPicture(id, FACE).toDataURL());
}

export const sitter = () => catPicture(chosenCat(), WHOLE).toDataURL();
