/* Auto, Light or Dark. */
import { followTheme } from "../pet/followTheme";
import { THEMES, type Theme } from "../shared/theme";

const LABELS: Record<Theme, string> = { auto: "Auto", light: "Light", dark: "Dark" };

export function showThemes() {
  // Made once, so a choice does not take the keyboard's place away.
  const buttons = THEMES.map((theme) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = LABELS[theme];
    button.onclick = () => void chrome.storage.local.set({ theme });
    return button;
  });
  document.getElementById("themes")!.replaceChildren(...buttons);
  return followTheme((chosen) =>
    THEMES.forEach((theme, i) => buttons[i].setAttribute("aria-pressed", String(theme === chosen))),
  );
}
