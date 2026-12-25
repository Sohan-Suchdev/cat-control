/* Small bits of wording used in more than one place. */
import type { Result } from "./state";

const two = (n: number) => String(n).padStart(2, "0");

/** m:ss, or H:MM:SS once there are hours. */
export function countdown(msLeft: number) {
  const total = Math.max(0, Math.ceil(msLeft / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  const seconds = two(total % 60);
  return hours ? `${hours}:${two(minutes)}:${seconds}` : `${minutes}:${seconds}`;
}

/** A length as it sits in a box to be typed over: "25", or "1:30" past an hour. */
export const typedLength = (minutes: number) =>
  minutes < 60 ? String(minutes) : `${Math.floor(minutes / 60)}:${two(minutes % 60)}`;

export const showLength = (minutes: number) =>
  minutes < 60 ? `${minutes} min` : countdown(minutes * 60_000);

export const describeResult = ({ minutes, visits, caught }: Result) =>
  `Focused: ${showLength(minutes)} · Blocked visits: ${visits} · Cursor caught: ${caught}`;

export const describeStreak = (days: number) => `Streak: ${days} ${days === 1 ? "day" : "days"}`;
