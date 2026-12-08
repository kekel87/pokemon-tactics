import { Category } from "../enums/category";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { hasLivingAllyWithin } from "./ally-search";

const BATTERY_MULTIPLIER = 1.3;
const BATTERY_RADIUS = 2;

/**
 * Batterie (battery): an ally's special moves deal ×1.3 while a living Batterie holder stands within
 * Manhattan r2 of it (canon: allies on the field; the holder itself is not boosted). Applied after the
 * roll like Plus, because the damage calc has no `state`.
 */
export function batteryMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
): number {
  if (move.category !== Category.Special) {
    return 1;
  }
  return hasLivingAllyWithin(
    state,
    attacker,
    BATTERY_RADIUS,
    (abilityId) => abilityId === "battery",
  )
    ? BATTERY_MULTIPLIER
    : 1;
}
