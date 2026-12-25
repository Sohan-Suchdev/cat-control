/* Everything Rory says, in one place. */
export const CORNER = ["you still there?", "psst.", "meow", "is that a crumb?"];
export const PICKED_UP = "mrrp";
export const SEARCH_SLAP = ["nope.", "not on my watch.", "I saw that."];

export const ARRIVE = ["oh?", "excuse me?"];
export const ARRIVE_AGAIN = ["again?!", "you NEVER learn.", "right. that does it."];
export const SLASHED = "oops.";
export const SLASH_IMPOSSIBLE = "it was like that when I got here.";
export const MISSED_ONE = "missed one.";
export const PUSHING = "heavy. so much rubbish.";
export const PUSHED = "boop.";
export const GRABBED = ["mine.", "too slow.", "thank you."];
export const HOLDING = "Esc if you want it back.";
export const GIVEN_BACK = "fine. have it back.";
export const LIGHTS_ON = ["nothing to see here.", "you were saying?", "back to it, then."];
export const PETTED = ["mrrp.", "work.", "I can see your tabs.", "no."];
export const BACK_TO_WORK = "good human.";
export const CATS_CLASH = ["hiss.", "they hate each other.", "too close."];
export const NAP_HINT = { wrong: "not there.", placed: "fine. one." };
export const JAM_HINT = "that one.";
export const SOLVED = "traitor.";
export const DONE = { full: "you did it!!", early: "fine." };

/** Only said when the history bears them out. */
export const SHE_REMEMBERS = {
  times: (n: string) => `that's ${n} times today.`,
  again: (site: string) => `${site}. again. of course.`,
  doingWell: "you were doing so well.",
  streak: (n: string) => `${n} days in a row. don't ruin it.`,
  yesterday: (minutes: number) =>
    `yesterday you lasted ${minutes} minute${minutes === 1 ? "" : "s"}.`,
  suspicious: "not one visit today. suspicious.",
};

/** Left where a distracting part of a page used to be. */
export const HIDDEN_NOTE = "Nothing to chase here. Look up what you came for.";

export const RULES = {
  naps: "Every row, column and blanket gets exactly one cat, and cats never touch, not even at the corners.",
  jam: (name: string) =>
    `Clear the light row so ${name} can walk out through the gap on the right. Boxes only slide along their length.`,
};

/** Third visit onwards she has had enough. */
export const arrival = (visits: number, random?: () => number) =>
  choose(visits < 3 ? ARRIVE : ARRIVE_AGAIN, random);

export const choose = <T>(items: readonly T[], random: () => number = Math.random) =>
  items[Math.floor(random() * items.length)];
