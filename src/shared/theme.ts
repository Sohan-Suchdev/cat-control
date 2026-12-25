/* Light, dark, or whatever the device is doing. */
export const THEMES = ["auto", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

export const parseTheme = (value: unknown): Theme => THEMES.find((t) => t === value) ?? "auto";

export const isDark = (theme: Theme, deviceDark: boolean) =>
  theme === "dark" || (theme === "auto" && deviceDark);
