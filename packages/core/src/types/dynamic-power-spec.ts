import type { DynamicPowerKind } from "../enums/dynamic-power-kind";

/**
 * Describes how a move's base power is recomputed at hit time from battle state.
 *
 * Extensible: future formulas needing parameters (custom thresholds, multipliers)
 * can add optional fields alongside `kind`.
 */
export interface DynamicPowerSpec {
  kind: DynamicPowerKind;
  /**
   * The highest power: at full target HP for `TargetHpScaled` (Presse Lourde 100, Presse and Essorage
   * 120), at the end of the streak for `SuccessStreakDouble`, once combined for `AfterTeamPartnerMove`.
   */
  maxPower?: number;
  /** The move that must have come just before, for `AfterTwinMove`. */
  twinMoveId?: string;
  /** The moves that combine with this one, for `AfterTeamPartnerMove`. */
  partnerMoveIds?: readonly [string, string];
}
