/* Small bits of wording used in more than one place. */
import type { Result } from "./state";

export const describeResult = ({ minutes, visits, caught }: Result) =>
  `Focused: ${minutes} min · Blocked visits: ${visits} · Cursor caught: ${caught}`;

export function countdown(msLeft: number) {
  const total = Math.max(0, Math.ceil(msLeft / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}
