/* Extension pages ask the background worker to change the state, so there is one writer. */
import type { Action, Visit } from "./state";

export const send = (action: Action): Promise<Visit | undefined> =>
  chrome.runtime.sendMessage(action);
