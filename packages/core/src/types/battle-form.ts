import type { BaseStats } from "./base-stats";

/** A form its holder can take during the battle, already worked out for its level, nature and spread. */
export interface BattleForm {
  definitionId: string;
  baseStats: BaseStats;
  combatStats: BaseStats;
  weight: number;
}
