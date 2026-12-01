/** Ce qu'est un lieu de la carte du monde : il choisit son icône et son action d'exploration. */
export const PlaceStyle = {
  Cave: "cave",
  Forest: "forest",
  Tower: "tower",
  Plant: "plant",
  Ruins: "ruins",
  Island: "island",
} as const;

export type PlaceStyle = (typeof PlaceStyle)[keyof typeof PlaceStyle];
