import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { repeatedProduct } from "../utils/repeated-product";
import { ignoresBreakableAbilities } from "./ability-suppression";
import { countLivingAlliesWithin } from "./ally-search";

const FRIEND_GUARD_RADIUS = 2;
const FRIEND_GUARD_MULTIPLIER = 0.75;

/**
 * Garde Amie (friend-guard): each living ally of the defender within Manhattan r2 reduces the damage
 * the defender takes to ×0.75. Multiplicative with screens (Protection/Mur Lumière). Applied in
 * handle-damage after the core damage calc (which lacks `state`). Inert in 1v1 (no ally on field), and
 * against Brise Moule.
 */
export function friendGuardMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  defender: PokemonInstance,
  move: MoveDefinition,
): number {
  const holders = countLivingAlliesWithin(
    state,
    defender,
    FRIEND_GUARD_RADIUS,
    (abilityId, ally) =>
      abilityId === "friend-guard" && !ignoresBreakableAbilities(attacker, ally, move),
  );
  return repeatedProduct(FRIEND_GUARD_MULTIPLIER, holders);
}
