/* The quick block list: one tap for the usual suspects. */
export interface Chip {
  name: string;
  domains: string[];
}

const chip = (name: string, ...domains: string[]): Chip => ({ name, domains });

export const PACKS: Record<string, Chip[]> = {
  Social: [
    chip("Instagram", "instagram.com"),
    chip("TikTok", "tiktok.com"),
    chip("X", "x.com", "twitter.com"),
    chip("Facebook", "facebook.com"),
    chip("Snapchat", "snapchat.com"),
    chip("Threads", "threads.com", "threads.net"),
  ],
  Video: [
    chip("YouTube", "youtube.com"),
    chip("Netflix", "netflix.com"),
    chip("Twitch", "twitch.tv"),
    chip("Disney+", "disneyplus.com"),
    chip("Prime Video", "primevideo.com"),
  ],
  "Chat and forums": [
    chip("Reddit", "reddit.com"),
    chip("Discord", "discord.com"),
    chip("WhatsApp Web", "web.whatsapp.com"),
    chip("Pinterest", "pinterest.com", "pinterest.co.uk"),
  ],
  "Shopping and games": [
    chip("Amazon", "amazon.com", "amazon.co.uk"),
    chip("Vinted", "vinted.co.uk", "vinted.com"),
    chip("ASOS", "asos.com"),
    chip("Steam", "steampowered.com", "steamcommunity.com"),
    chip("Roblox", "roblox.com"),
  ],
};

const CHIPS = Object.values(PACKS).flat();

export const isOn = (chip: Chip, sites: string[]) => chip.domains.every((d) => sites.includes(d));

/** Sites on the list that no chip switched on accounts for: the ones typed in by hand. */
export function ownSites(sites: string[]) {
  const covered = new Set(CHIPS.filter((c) => isOn(c, sites)).flatMap((c) => c.domains));
  return sites.filter((site) => !covered.has(site));
}

/** How many sites are on the list as a person would count them: X is one, not two domains. */
export const countSites = (sites: string[]) =>
  CHIPS.filter((c) => isOn(c, sites)).length + ownSites(sites).length;

/** What to call a site on the sign: "YouTube" rather than "youtube". */
export function displayName(site: string, fallback: string) {
  const known = CHIPS.find((c) => c.domains.includes(site));
  return known?.name ?? fallback.charAt(0).toUpperCase() + fallback.slice(1);
}
