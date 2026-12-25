/**
 * Why a move can't be picked this turn, whatever it would aim at. Every rule that bars a move in
 * `getLegalActions` has its value here, so the player is always told. `NoTarget` is the only one that
 * depends on the board: nothing to aim at.
 */
export const MoveBlockReason = {
  Frozen: "frozen",
  Asleep: "asleep",
  NotAsleep: "not-asleep",
  Paralyzed: "paralyzed",
  Taunt: "taunt",
  Torment: "torment",
  Repeat: "repeat",
  Disable: "disable",
  Encore: "encore",
  HeldItem: "held-item",
  Gravity: "gravity",
  Imprison: "imprison",
  HealBlock: "heal-block",
  SoundBlock: "sound-block",
  Grudge: "grudge",
  ChoiceLock: "choice-lock",
  LockIn: "lock-in",
  FirstActionOnly: "first-action-only",
  OtherMovesFirst: "other-moves-first",
  Spent: "spent",
  NoBerry: "no-berry",
  NoEatenBerry: "no-eaten-berry",
  NothingToFling: "nothing-to-fling",
  WrongSpecies: "wrong-species",
  WrongWeather: "wrong-weather",
  NoTarget: "no-target",
} as const;

export type MoveBlockReason = (typeof MoveBlockReason)[keyof typeof MoveBlockReason];
