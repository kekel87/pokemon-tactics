/** Ce que fait un objet du sac de l'Aventure. */
export const AdventureItemEffectKind = {
  Ball: "ball",
  Heal: "heal",
  Cure: "cure",
  /** Hors combat seulement : la table des évolutions dit qui il fait évoluer. */
  Evolve: "evolve",
} as const;

export type AdventureItemEffectKind =
  (typeof AdventureItemEffectKind)[keyof typeof AdventureItemEffectKind];
