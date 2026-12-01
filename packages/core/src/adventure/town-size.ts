/** Taille de l'icône d'une ville sur la carte du monde. */
export const TownSize = {
  Village: "village",
  Town: "town",
  City: "city",
  Metropolis: "metropolis",
} as const;

export type TownSize = (typeof TownSize)[keyof typeof TownSize];
