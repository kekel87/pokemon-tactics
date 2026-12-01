/** Condition d'ouverture d'une liaison ; seul le lot 6 du mode Aventure en fermera (`docs/aventure.md`). */
export const WorldMapUnlock = {
  Start: "start",
  Surf: "surf",
} as const;

export type WorldMapUnlock = (typeof WorldMapUnlock)[keyof typeof WorldMapUnlock];
