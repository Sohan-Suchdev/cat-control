/* How long a session may last, and reading a length someone typed. */
export const MIN_SESSION = 1;
export const MAX_SESSION = 12 * 60;

export const isSessionLength = (minutes: number) =>
  minutes >= MIN_SESSION && minutes <= MAX_SESSION;

const MINS = "(?:m|min|mins|minute|minutes)";
const CLOCK = /^(\d+):([0-5]\d)$/;
const HOURS = new RegExp(
  `^(\\d+(?:\\.\\d+)?)\\s*(?:h|hr|hrs|hour|hours)\\s*(?:(\\d+)\\s*${MINS}?)?$`,
);
const MINUTES = new RegExp(`^(\\d+)\\s*${MINS}?$`);

function read(text: string) {
  const clock = CLOCK.exec(text) ?? HOURS.exec(text);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2] ?? 0);
  return Number(MINUTES.exec(text)?.[1] ?? NaN);
}

/** Whole minutes for "90", "90m", "1h 30m", "1:30" or "2.5h", or null if that is not a session. */
export function parseDuration(text: string): number | null {
  const minutes = Math.round(read(text.trim().toLowerCase()));
  return isSessionLength(minutes) ? minutes : null;
}
