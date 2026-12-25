/* Everything Rory says, in one place. */
export const CORNER = ["you still there?", "psst.", "meow", "is that a crumb?"];
export const PICKED_UP = "mrrp";
export const SEARCH_SLAP = ["nope.", "not on my watch.", "I saw that."];

export const choose = <T>(items: readonly T[], random: () => number = Math.random) =>
  items[Math.floor(random() * items.length)];
