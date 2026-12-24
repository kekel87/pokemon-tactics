/** Why the holder of its Mega Stone can't Mega Evolve now. */
export const MegaBlockReason = {
  /** Its team has already Mega Evolved in this battle. */
  TeamSpent: "team-spent",
  /** It fights as a copy of another mon (Morphing). */
  Transformed: "transformed",
  /** It has already used its move of the turn, or it isn't its turn. */
  TooLate: "too-late",
} as const;

export type MegaBlockReason = (typeof MegaBlockReason)[keyof typeof MegaBlockReason];
