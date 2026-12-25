export type AdventureTrainerKind =
  | "route"
  | "rival"
  | "gym-leader"
  | "rocket"
  | "elite-four"
  | "champion";

export interface AdventureTrainerMember {
  readonly species: string;
  readonly level: number;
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
}
