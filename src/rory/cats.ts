/* The cats to choose from, and which one is being drawn. Whichever coat she wears, she is Rory. */
import { type Coat, type Material, patches, type Shades } from "./coat";
import { calico, plain, points, tabby, tuxedo } from "./coats";

export interface Cat {
  label: string;
  coat: Coat;
  /** Iris, iris shadow and the lower glint. */
  eyes: readonly [string, string, string];
  colours: Record<Material, Shades>;
}

const PINK: Shades = ["#9c5a58", "#cf8580", "#e8aaa2", "#4e2a26"];

export const CATS = {
  tortoiseshell: {
    label: "Tortoiseshell",
    coat: patches,
    eyes: ["#a5e667", "#5fae44", "#b9d9c0"],
    colours: {
      blk: ["#231815", "#38271f", "#50392d", "#120b0a"],
      brn: ["#422d22", "#634533", "#805d46", "#1c110d"],
      org: ["#77502f", "#a06f49", "#c08f64", "#34200f"],
      gin: ["#8a4a20", "#c46f30", "#e0954f", "#43210f"],
      crm: ["#a07b5b", "#c9a380", "#e6cba9", "#4e3524"],
      pnk: PINK,
    },
  },
  ginger: {
    label: "Ginger tabby",
    coat: tabby,
    eyes: ["#ffd65c", "#cf9428", "#fff0b8"],
    colours: {
      blk: ["#a9551f", "#d97f34", "#f0a354", "#4f2510"],
      brn: ["#8a3f16", "#b95f22", "#d27a35", "#4f2510"],
      org: ["#a9551f", "#d97f34", "#f0a354", "#4f2510"],
      gin: ["#a9551f", "#d97f34", "#f0a354", "#4f2510"],
      crm: ["#cfa074", "#f2d3aa", "#fff0d6", "#6b4022"],
      pnk: PINK,
    },
  },
  grey: {
    label: "Grey tabby",
    coat: tabby,
    eyes: ["#c8e06a", "#86a83c", "#e8f3c0"],
    colours: {
      blk: ["#5b5c68", "#80828f", "#a3a5b0", "#25262e"],
      brn: ["#3c3d48", "#545662", "#6c6e7b", "#25262e"],
      org: ["#5b5c68", "#80828f", "#a3a5b0", "#25262e"],
      gin: ["#5b5c68", "#80828f", "#a3a5b0", "#25262e"],
      crm: ["#a9a9b2", "#d5d5da", "#f2f2f3", "#4a4b55"],
      pnk: PINK,
    },
  },
  black: {
    label: "Black",
    coat: plain,
    eyes: ["#ffd84f", "#d29a22", "#fff2b0"],
    colours: {
      blk: ["#17151d", "#292632", "#454152", "#08070b"],
      brn: ["#17151d", "#292632", "#454152", "#08070b"],
      org: ["#17151d", "#292632", "#454152", "#08070b"],
      gin: ["#17151d", "#292632", "#454152", "#08070b"],
      crm: ["#211e29", "#36323f", "#524d60", "#08070b"],
      pnk: PINK,
    },
  },
  tuxedo: {
    label: "Tuxedo",
    coat: tuxedo,
    eyes: ["#a5e667", "#5fae44", "#dff5c8"],
    colours: {
      blk: ["#17161c", "#2b2933", "#474452", "#08070b"],
      brn: ["#17161c", "#2b2933", "#474452", "#08070b"],
      org: ["#17161c", "#2b2933", "#474452", "#08070b"],
      gin: ["#17161c", "#2b2933", "#474452", "#08070b"],
      crm: ["#b9b6bd", "#ece9e6", "#ffffff", "#3b3944"],
      pnk: PINK,
    },
  },
  calico: {
    label: "Calico",
    coat: calico,
    eyes: ["#a5e667", "#5fae44", "#dff5c8"],
    colours: {
      blk: ["#c4b5a3", "#f0e6d8", "#ffffff", "#4b3a30"],
      brn: ["#2a2020", "#413230", "#5b4844", "#170f0f"],
      org: ["#a9551f", "#dc8136", "#f3a758", "#4f2510"],
      gin: ["#a9551f", "#dc8136", "#f3a758", "#4f2510"],
      crm: ["#c4b5a3", "#f7efe4", "#ffffff", "#4b3a30"],
      pnk: PINK,
    },
  },
  siamese: {
    label: "Siamese",
    coat: points,
    eyes: ["#7cc8ff", "#3f86cf", "#d6efff"],
    colours: {
      blk: ["#c3a783", "#e8d4b4", "#f9ecd6", "#4a3327"],
      brn: ["#33221c", "#4d352b", "#69493b", "#1c110d"],
      org: ["#c3a783", "#e8d4b4", "#f9ecd6", "#4a3327"],
      gin: ["#c3a783", "#e8d4b4", "#f9ecd6", "#4a3327"],
      crm: ["#c9ad8a", "#f0dfc3", "#fff6e6", "#4a3327"],
      pnk: PINK,
    },
  },
} satisfies Record<string, Cat>;

export type CatId = keyof typeof CATS;

export const CAT_IDS = Object.keys(CATS) as CatId[];

export const parseCat = (value: unknown): CatId =>
  CAT_IDS.find((id) => id === value) ?? "tortoiseshell";

let chosen: CatId = "tortoiseshell";

/** Everything drawn from now on wears this coat. */
export const setCat = (id: CatId) => void (chosen = id);

export const chosenCat = () => chosen;

export const wearing = (): Cat => CATS[chosen];
