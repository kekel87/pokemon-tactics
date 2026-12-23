/** The family of held items a move borrows its type from. */
export const HeldItemTypeSource = {
  /** Jugement (judgment). */
  Plate: "plate",
  /** Techno-Buster (techno-blast). */
  Drive: "drive",
  /** Coup Varia-Type (multi-attack). */
  Memory: "memory",
  /** Don Naturel (natural-gift): the berry gives the power too, and is spent. */
  Berry: "berry",
} as const;

export type HeldItemTypeSource = (typeof HeldItemTypeSource)[keyof typeof HeldItemTypeSource];
