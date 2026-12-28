import type { SceneryLook } from "@pokemon-tactic/render-ports";

export interface SceneryTrial {
  readonly name: string;
  readonly note: string;
  /** Null: the way of the game today. */
  readonly look: SceneryLook | null;
}

const INKED: SceneryLook = {
  outline: 1,
  outlineTint: 0,
  fold: 0.45,
  isPlain: true,
  isPixelated: false,
  saturation: 1.1,
  contrast: 1.05,
  ground: { grain: 0.7, isPlain: false, saturation: 1, edge: 0.5 },
};

/** The drawings of the map to choose from (28/12), after today's. */
export const SCENERY_TRIALS: readonly SceneryTrial[] = [
  { name: "Actuel", note: "La carte telle qu'elle est aujourd'hui.", look: null },
  {
    name: "Nouveau",
    note: "Trait noir sur les objets et les murs, sol un peu adouci, trait teinté au bord des marches.",
    look: INKED,
  },
  {
    name: "Nouveau, sol détaillé",
    note: "Pareil, mais le sol garde toute sa texture.",
    look: { ...INKED, ground: { grain: 1, isPlain: false, saturation: 1, edge: 0.5 } },
  },
];
