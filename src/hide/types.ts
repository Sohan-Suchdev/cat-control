/* The shape of one site's hide rules. Each site keeps its own small file of them. */
export interface Part {
  /** CSS selectors to take away. One that no longer matches simply does nothing. */
  hide: string[];
  /** Only on these paths (with their query). Everywhere if left out. */
  path?: RegExp;
  /** Where to leave the short line saying why it is empty. */
  note?: string;
}

export interface Switch {
  id: string;
  label: string;
  parts: Part[];
  /** Choose the second of these tabs whenever the first is selected, on these paths. */
  preferSecondTab?: { tabs: string; path: RegExp };
}

export interface SiteRules {
  name: string;
  hosts: string[];
  switches: Switch[];
}
