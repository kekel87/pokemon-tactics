/** Ce que fait un objet du sac de l'Aventure. */
export const AdventureItemEffectKind = {
  Ball: "ball",
  Heal: "heal",
  Cure: "cure",
  /** Hors combat seulement : la table des évolutions dit qui il fait évoluer. */
  Evolve: "evolve",
  /** Sur la carte : plus aucun sauvage ne surprend pendant quelques étapes. */
  Repel: "repel",
  /** Sur la carte : fait venir un sauvage évolué. */
  Lure: "lure",
} as const;

export type AdventureItemEffectKind =
  (typeof AdventureItemEffectKind)[keyof typeof AdventureItemEffectKind];
