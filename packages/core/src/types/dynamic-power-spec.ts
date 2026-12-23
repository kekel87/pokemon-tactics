import type { DynamicPowerKind } from "../enums/dynamic-power-kind";

/**
 * Describes how a move's base power is recomputed at hit time from battle state.
 *
 * Extensible: future formulas needing parameters (custom thresholds, multipliers)
 * can add optional fields alongside `kind`.
 */
export interface DynamicPowerSpec {
  kind: DynamicPowerKind;
  /** Power at full target HP for `TargetHpScaled` (Presse Lourde 100, Presse and Essorage 120). */
  maxPower?: number;
  /** The move that must have come just before, for `AfterTwinMove`. */
  twinMoveId?: string;
}
