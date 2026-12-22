/**
 * Ce que devient une ball lancée sur une case (plan 259) : le sauvage capturé ou échappé, la case
 * vide où elle se perd, le dresseur adverse qui la bloque.
 */
export const BallOutcome = {
  Captured: "captured",
  BrokeFree: "broke_free",
  Missed: "missed",
  Blocked: "blocked",
} as const;

export type BallOutcome = (typeof BallOutcome)[keyof typeof BallOutcome];
