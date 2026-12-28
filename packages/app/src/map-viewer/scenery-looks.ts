import { SCENERY_LOOK, type SceneryLook } from "@pokemon-tactic/render-ports";

export interface SceneryTrial {
  readonly name: string;
  readonly note: string;
  /** Null: the way of the game before. */
  readonly look: SceneryLook | null;
}

/** The drawing of the game, and the one from before to compare. */
export const SCENERY_TRIALS: readonly SceneryTrial[] = [
  { name: "Avant", note: "Le dessin d'avant, pour comparer.", look: null },
  {
    name: "Nouveau",
    note: "Trait noir sur les objets et les murs, sol un peu adouci, trait teinté au bord des marches.",
    look: SCENERY_LOOK,
  },
];
