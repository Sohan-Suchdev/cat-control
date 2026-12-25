/* During a session, spots a blocked site being typed into a search box. */
import { parseState, type State } from "../shared/state";
import { loadState, watch } from "../shared/storage";
import { findMention, isSearchField, traitsOf } from "./search";

/** A pause in typing, so "youtubers" is not cut off halfway through. */
const PAUSE = 350;

type Field = HTMLInputElement | HTMLTextAreaElement;

/** Cuts the name out the way typing would, so that the page's own scripts notice. */
function cut(field: Field, start: number, end: number) {
  const prototype = Object.getPrototypeOf(field) as Field;
  const value = field.value.slice(0, start) + field.value.slice(end);
  Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(field, value);
  field.setSelectionRange(start, start);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

export function watchSearches(onMention: (field: Field, site: string, slap: () => void) => void) {
  let state: State | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new AbortController();
  void loadState().then((loaded) => (state = loaded));
  const unwatch = watch("state", (value) => (state = parseState(value)));

  const mention = (field: Field) =>
    state?.session && Date.now() < state.session.endsAt
      ? findMention(field.value, state.sites)
      : undefined;

  document.addEventListener(
    "input",
    (event) => {
      // Ignore our own edit, and anything a script made up.
      if (!event.isTrusted) return;
      clearTimeout(timer);
      const field = event.composedPath()[0];
      if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return;
      if (!isSearchField(traitsOf(field))) return;
      timer = setTimeout(() => {
        const found = mention(field);
        if (!found) return;
        onMention(field, found.site, () => {
          const now = mention(field);
          if (now) cut(field, now.start, now.end);
        });
      }, PAUSE);
    },
    { capture: true, signal: listeners.signal },
  );

  return () => {
    clearTimeout(timer);
    listeners.abort();
    if (chrome.runtime?.id) unwatch();
  };
}
