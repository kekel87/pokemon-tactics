import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { ignoresBreakableAbilities } from "./ability-suppression";
import { hasLivingAllyWithin } from "./ally-search";

const FRIEND_GUARD_RADIUS = 2;
const FRIEND_GUARD_MULTIPLIER = 0.75;

/**
 * Garde Amie (friend-guard): a living ally of the defender within Manhattan r2 reduces the damage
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
  if (ignoresBreakableAbilities(attacker, move)) {
    return 1;
  }
  return hasLivingAllyWithin(
    state,
    defender,
    FRIEND_GUARD_RADIUS,
    (abilityId) => abilityId === "friend-guard",
  )
    ? FRIEND_GUARD_MULTIPLIER
    : 1;
}
