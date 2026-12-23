import { ConditionKind } from "../enums/condition-kind";
import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { effectiveAbilityId } from "./effective-ability";
import { areOppositeGenders } from "./effective-gender";

const COMMANDER_RADIUS = 2;

/**
 * Evaluates an `Effect.appliesIf` predicate at application time.
 * Shared by status / damage / heal handlers. Model-agnostic (round & CT).
 */
export function effectConditionHolds(
  condition: ConditionKind,
  attacker: PokemonInstance,
  target: PokemonInstance,
  state: BattleState,
): boolean {
  switch (condition) {
    case ConditionKind.TargetBoostedRecently:
      return target.hasFreshStatBoost === true;
    case ConditionKind.TargetIsAlly:
      return attacker.playerId === target.playerId;
    case ConditionKind.TargetIsEnemy:
      return attacker.playerId !== target.playerId;
    case ConditionKind.TargetOppositeGender:
      return areOppositeGenders(attacker, target);
    case ConditionKind.CommanderNearby:
      return [...state.pokemon.values()].some(
        (ally) =>
          ally.id !== attacker.id &&
          ally.playerId === attacker.playerId &&
          ally.currentHp > 0 &&
          effectiveAbilityId(ally) === "commander" &&
          manhattanDistance(ally.position, attacker.position) <= COMMANDER_RADIUS,
      );
    default:
      return false;
  }
}
