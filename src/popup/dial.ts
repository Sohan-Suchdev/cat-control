/* The maths of the circular dial: one full turn is two hours. A longer length can be typed, and
   the dial then just shows full. */
export const MIN_MINUTES = 5;
export const MAX_MINUTES = 120;
const STEP = 5;

const within = (minutes: number) => Math.max(MIN_MINUTES, Math.min(MAX_MINUTES, minutes));

export function stepMinutes(minutes: number, steps: number) {
  // A typed length past either end stays put when stepped further out.
  const outward = steps > 0 ? minutes > MAX_MINUTES : minutes < MIN_MINUTES;
  return outward ? minutes : within(minutes + steps * STEP);
}

/** Minutes for a pointer at (x, y) from the dial's centre, given where the handle was. */
export function minutesAt(x: number, y: number, previous: number): number {
  const turn = (Math.atan2(x, -y) / (Math.PI * 2) + 1) % 1;
  const minutes = within(Math.round((turn * MAX_MINUTES) / STEP) * STEP);
  if (previous > MAX_MINUTES) return minutes;
  // Dragging across twelve o'clock sticks at the end instead of wrapping round.
  return Math.abs(minutes - previous) > MAX_MINUTES / 2 ? within(previous > 60 ? 999 : 0) : minutes;
}
