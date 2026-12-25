/* Her current name, kept up to date on whatever page shows it. */
import { DEFAULT_NAME, parseName } from "../shared/name";
import { watch } from "../shared/storage";

let current = DEFAULT_NAME;

export const catName = () => current;

export async function followName(onChange: () => void = () => {}) {
  current = parseName((await chrome.storage.local.get("name")).name);
  return watch("name", (value) => {
    current = parseName(value);
    onChange();
  });
}
