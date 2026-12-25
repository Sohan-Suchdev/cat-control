import { followCat } from "../pet/follow";
import { loadPlacement } from "../shared/storage";
import { createCompanion } from "./companion";

/* Injected twice (by the manifest and by the worker) she must still be one cat. */
const scope = globalThis as { catControlLoaded?: boolean };

if (!scope.catControlLoaded && document.documentElement instanceof HTMLElement) {
  scope.catControlLoaded = true;
  // After an update the old script's cat is left behind, deaf to everything. Replace her.
  document.querySelectorAll("cat-control-pet").forEach((old) => old.remove());
  void followCat().then(loadPlacement).then(createCompanion);
}
