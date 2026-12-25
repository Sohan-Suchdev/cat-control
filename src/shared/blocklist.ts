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

const DOMAIN = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z][a-z0-9-]*[a-z]$/;

/** Turns whatever was typed into a bare domain, or undefined if it is not one.
    "https://www.Example.com/page" and "example" both become "example.com". */
export function normaliseSite(input: string): string | undefined {
  let text = input.trim().toLowerCase();
  if (/^[a-z0-9-]+$/.test(text) && text !== "localhost") text += ".com";
  const host = hostOf(text.includes("://") ? text : `https://${text}`)?.replace(/^www\./, "");
  return host && (host === "localhost" || DOMAIN.test(host)) ? host : undefined;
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
