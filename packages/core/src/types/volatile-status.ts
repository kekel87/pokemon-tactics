import type { StatName } from "../enums/stat-name";
import type { StatusType } from "../enums/status-type";

export interface VolatileStatus {
  type: StatusType;
  remainingTurns: number;
  sourceId?: string;
  /** Trapped only: the trap holds while its source stays within this many tiles, beside it by default. */
  linkRadius?: number;
  damagePerTurn?: number;
  /** Trapped only: stages lost at the end of each turn, by the hand of its source (Octoprise). */
  dropsPerTurn?: { stat: StatName; stages: number }[];
  statChangeApplied?: boolean;
  /** Intimidated only: the Attack stages it really moved, given back when the aura lifts. */
  appliedStages?: number;
  /**
   * Intimidated only (plan 227): the Acharné / Battant boost this drop woke, given back with the
   * aura's -1 when it lifts — otherwise each walk-in / walk-out cycle would stack another +2.
   */
  retaliation?: { stat: StatName; stages: number }[];
  moveId?: string;
}
