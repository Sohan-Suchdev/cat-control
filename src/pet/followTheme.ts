/* Puts the chosen theme on an extension page and says when its room should be painted at night. */
import { watch } from "../shared/storage";
import { isDark, parseTheme, type Theme } from "../shared/theme";

export async function followTheme(onChange: (theme: Theme) => void = () => {}) {
  const device = matchMedia("(prefers-color-scheme: dark)");
  let theme: Theme = "auto";
  const apply = (value: unknown) => {
    theme = parseTheme(value);
    document.documentElement.dataset.theme = theme;
    onChange(theme);
  };
  apply((await chrome.storage.local.get("theme")).theme);
  watch("theme", apply);
  device.addEventListener("change", () => onChange(theme));
  return { night: () => isDark(theme, device.matches) };
}
