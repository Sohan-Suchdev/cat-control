import { loadPlacement } from "../shared/storage";
import { createCompanion } from "./companion";

if (document.documentElement instanceof HTMLElement) void loadPlacement().then(createCompanion);
