import type { SceneryLook } from "@pokemon-tactic/render-ports";

export interface SceneryTrial {
  readonly name: string;
  readonly note: string;
  /** Null: the way of the game today. */
  readonly look: SceneryLook | null;
}

const LIKE_SPRITES: SceneryLook = {
  outline: 1,
  outlineTint: 0,
  fold: 0.45,
  isPlain: true,
  isPixelated: true,
  saturation: 1.15,
  contrast: 1.08,
  ground: { grain: 0.45, isPlain: false, saturation: 0.95, edge: 0.75 },
};

/** The drawings of the map to choose from (28/12), the best one first after today's. */
export const SCENERY_TRIALS: readonly SceneryTrial[] = [
  { name: "Actuel", note: "La carte telle qu'elle est aujourd'hui.", look: null },
  {
    name: "Sol calme (mon conseil)",
    note: "Objets dessinés comme les sprites. Le sol garde son dessin, plus doux, avec un trait au bord des marches.",
    look: LIKE_SPRITES,
  },
  {
    name: "Sol net",
    note: "Mêmes objets. Sol en quatre tons nets, un trait au bord des marches.",
    look: {
      ...LIKE_SPRITES,
      ground: { grain: 0.8, isPlain: true, saturation: 0.95, edge: 0.75 },
    },
  },
  {
    name: "Sol net et doux",
    note: "Sol en tons nets, très peu contrastés : les Pokémon ressortent le plus.",
    look: { ...LIKE_SPRITES, ground: { grain: 0.4, isPlain: true, saturation: 0.9, edge: 0.75 } },
  },
  {
    name: "Traits teintés",
    note: "Sol calme, mais les traits prennent la couleur sombre de l'objet au lieu du noir.",
    look: {
      ...LIKE_SPRITES,
      outlineTint: 0.32,
      ground: { grain: 0.45, isPlain: false, saturation: 0.95, edge: 0.45 },
    },
  },
  {
    name: "Ancien sol",
    note: "Objets dessinés comme les sprites, sol d'aujourd'hui.",
    look: { ...LIKE_SPRITES, ground: null },
  },
];
