import type { SceneryLook } from "@pokemon-tactic/render-ports";

export interface SceneryTrial {
  readonly name: string;
  readonly note: string;
  /** Null: the way of the game today. */
  readonly look: SceneryLook | null;
}

const WHOLE: SceneryLook = {
  outline: 1,
  outlineTint: 0,
  fold: 0.45,
  isPlain: true,
  isPixelated: true,
  saturation: 1.15,
  contrast: 1.08,
};
const UNTOUCHED = { isPlain: false, isPixelated: false, saturation: 1, contrast: 1 } as const;

/** The drawings of the scenery to choose from (28/12), the best one first after today's. */
export const SCENERY_TRIALS: readonly SceneryTrial[] = [
  { name: "Actuel", note: "Le décor tel qu'il est dans le jeu.", look: null },
  {
    name: "Comme les sprites (mon conseil)",
    note: "Trait noir, trois tons nets, mêmes gros pixels que les Pokémon, couleurs plus vives.",
    look: WHOLE,
  },
  {
    name: "Trait teinté",
    note: "Pareil, mais le trait prend la couleur sombre de l'objet : les Pokémon ressortent plus.",
    look: { ...WHOLE, outlineTint: 0.32 },
  },
  {
    name: "Trait et tons, fin",
    note: "Trait noir et tons nets, sans les gros pixels : plus lisse.",
    look: { ...WHOLE, isPixelated: false },
  },
  {
    name: "Trait seul",
    note: "Le décor actuel avec un trait noir autour de chaque objet.",
    look: { ...WHOLE, ...UNTOUCHED },
  },
  {
    name: "Tons seuls",
    note: "Trois tons nets par objet, sans trait.",
    look: { ...WHOLE, ...UNTOUCHED, isPlain: true, outline: 0, fold: 0 },
  },
];
