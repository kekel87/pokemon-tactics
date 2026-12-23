/**
 * Gates a (secondary) effect on a battle-state predicate evaluated at application time.
 * Extensible: future conditional effects add a variant here and a check in the effect handler.
 */
export const ConditionKind = {
  /**
   * The target holds a stat boost it has not yet "cashed in" by acting
   * (`PokemonInstance.hasFreshStatBoost`). Drives Alluring Voice (confusion) and
   * Burning Jealousy (burn) — the CT-equivalent of Showdown's `statsRaisedThisTurn`.
   */
  TargetBoostedRecently: "target_boosted_recently",
  /** The target is on the caster's team (pollen-puff heal branch). */
  TargetIsAlly: "target_is_ally",
  /** The target is on an opposing team (pollen-puff damage branch). */
  TargetIsEnemy: "target_is_enemy",
  /** Caster and target have opposite genders, neither genderless (captivate). */
  TargetOppositeGender: "target_opposite_gender",
  /** A standing ally with Commandant (commander) is within two tiles of the caster (order-up). */
  CommanderNearby: "commander_nearby",
} as const;

export type ConditionKind = (typeof ConditionKind)[keyof typeof ConditionKind];
