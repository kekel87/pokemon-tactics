import type { HeldItemId, StatName } from "@pokemon-tactic/core";

export type AdventureTrainerKind =
  | "route"
  | "rival"
  | "gym-leader"
  | "rocket"
  | "elite-four"
  | "champion"
  /** Des Pokémon sans dresseur, dans une épreuve d'Alola (plan 331) : ils se battent, sans capture. */
  | "trial";

export interface AdventureTrainerMember {
  readonly species: string;
  readonly level: number;
  /** La Méga-Gemme qu'il tient dans le jeu : il méga-évolue en combat. */
  readonly megaStone?: HeldItemId;
}

export interface AdventureTrainer {
  readonly id: string;
  readonly kind: AdventureTrainerKind;
  readonly classId: string;
  /** Le nom français ; à l'écran, `getTrainerName` le rend dans la langue du joueur. */
  readonly name: string;
  readonly nodeId: string;
  /** Bâtiment d'une ville ou lieu à étapes (`ss-anne`, `rocket-hideout`, `silph-co`...) ; absent pour un dresseur de route. */
  readonly site?: string;
  readonly team: readonly AdventureTrainerMember[];
  readonly reward: number;
  /** L'aura d'un Pokémon Dominant : les crans de hausse du premier de l'équipe, dès le début du combat. */
  readonly boosts?: Partial<Readonly<Record<StatName, number>>>;
}
