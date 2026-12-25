/* Whether what was typed into the new tab's box is an address to open or words to search for. */
const HOST = /^(localhost|(\d{1,3}\.){3}\d{1,3}|([\w-]+\.)+[a-z]{2,})(:\d+)?([/?#]|$)/i;
/** This machine, or a bare IP address: rarely served over https. */
const LOCAL = /^(localhost|(\d{1,3}\.){3}\d{1,3})(?=[:/?#]|$)/i;
/** Endings far more often meant as a file name than as a country. */
const FILES = /^[\w-]+\.(js|ts|py|md|txt|css|html|json|pdf)$/i;

export function asAddress(text: string): string | null {
  const typed = text.trim();
  const scheme = /^https?:\/\//i.test(typed);
  if (!scheme && (/\s/.test(typed) || FILES.test(typed) || !HOST.test(typed))) return null;
  const plain = LOCAL.test(typed) ? "http" : "https";
  try {
    return new URL(scheme ? typed : `${plain}://${typed}`).href;
  } catch {
    return null;
  }
}
