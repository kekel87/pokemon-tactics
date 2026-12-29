import { Category } from "../enums/category";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { repeatedProduct } from "../utils/repeated-product";
import { countLivingAlliesWithin } from "./ally-search";

const BATTERY_MULTIPLIER = 1.3;
const BATTERY_RADIUS = 2;

/**
 * Batterie (battery): an ally's special moves deal ×1.3 for each living Batterie holder within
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
  const holders = countLivingAlliesWithin(
    state,
    attacker,
    BATTERY_RADIUS,
    (abilityId) => abilityId === "battery",
  );
  return repeatedProduct(BATTERY_MULTIPLIER, holders);
}
