/* Auto, Light or Dark. */
import { followTheme } from "../pet/followTheme";
import { THEMES, type Theme } from "../shared/theme";

const LABELS: Record<Theme, string> = { auto: "Auto", light: "Light", dark: "Dark" };

function render(chosen: Theme) {
  document.getElementById("themes")!.replaceChildren(
    ...THEMES.map((theme) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = LABELS[theme];
      button.setAttribute("aria-pressed", String(theme === chosen));
      button.onclick = () => void chrome.storage.local.set({ theme });
      return button;
    }),
  );
}

export const showThemes = () => followTheme(render);
