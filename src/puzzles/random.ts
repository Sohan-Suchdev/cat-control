export type Random = () => number;

export const below = (n: number, random: Random) => Math.floor(random() * n);

/** Shuffles in place and returns the same list. */
export function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = below(i + 1, random);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}
