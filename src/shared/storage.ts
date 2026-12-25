/* Typed access to what is kept in chrome.storage.local. */
import { parsePlacement, type Placement } from "./position";
import { parseState, type State } from "./state";

export async function loadPlacement(): Promise<Placement> {
  const { placement } = await chrome.storage.local.get("placement");
  return parsePlacement(placement);
}

export const savePlacement = (placement: Placement) => chrome.storage.local.set({ placement });

/** Calls back whenever `key` changes, from any tab. Returns a function that stops listening. */
export function watch(key: string, onChange: (value: unknown) => void) {
  const listener = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
    if (area === "local" && key in changes) onChange(changes[key].newValue);
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export async function loadState(): Promise<State> {
  const { state } = await chrome.storage.local.get("state");
  return parseState(state);
}

export const saveState = (state: State) => chrome.storage.local.set({ state });
