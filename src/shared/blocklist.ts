/* Which addresses count as a blocked site: the domain itself and its subdomains. */
const hostOf = (url: string) => {
  try {
    const { protocol, hostname } = new URL(url);
    if (protocol === "http:" || protocol === "https:") return hostname.replace(/\.$/, "");
  } catch {
    return undefined;
  }
  return undefined;
};

/** Turns whatever was typed into a bare domain, or undefined if it is not one. */
export function normaliseSite(input: string): string | undefined {
  const text = input.trim();
  const host = hostOf(text.includes("://") ? text : `https://${text}`)?.replace(/^www\./, "");
  if (!host || !/^[a-z0-9.-]+$/.test(host)) return undefined;
  return host.includes(".") || host === "localhost" ? host : undefined;
}

export function blockedSite(url: string, sites: string[]): string | undefined {
  const host = hostOf(url);
  if (!host) return undefined;
  return sites.find((site) => host === site || host.endsWith(`.${site}`));
}

/** What people call it: "youtube" for youtube.com, "bbc" for bbc.co.uk. */
export function siteName(site: string): string {
  const labels = site.split(".");
  const countryStyle = labels.length > 2 && /^(co|com|org|net|ac|gov)$/.test(labels.at(-2)!);
  return labels.at(countryStyle ? -3 : -2) ?? site;
}
