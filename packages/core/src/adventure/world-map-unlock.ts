/** Condition d'ouverture d'une liaison ; seul le lot 6 du mode Aventure en fermera (`docs/aventure.md`). */
export const WorldMapUnlock = {
  Start: "start",
  Surf: "surf",
  /** Route d'une région voisine, dessinée sur la carte commune : rien ne l'ouvre depuis celle-ci. */
  Elsewhere: "elsewhere",
} as const;

export type WorldMapUnlock = (typeof WorldMapUnlock)[keyof typeof WorldMapUnlock];
