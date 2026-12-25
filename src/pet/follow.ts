/* Keeps whatever draws her in the cat that was picked, in every open tab. */
import { parseCat, setCat } from "../rory/cats";
import { watch } from "../shared/storage";

export async function followCat(onChange?: () => void) {
  const { cat } = await chrome.storage.local.get("cat");
  setCat(parseCat(cat));
  return watch("cat", (value) => {
    setCat(parseCat(value));
    onChange?.();
  });
}
