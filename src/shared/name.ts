/* What the cat is called. */
export const DEFAULT_NAME = "Rory";
export const NAME_LENGTH = 20;

export function parseName(value: unknown) {
  const typed = typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
  // By characters, not code units, so nothing is cut in half.
  return [...typed].slice(0, NAME_LENGTH).join("").trim() || DEFAULT_NAME;
}
