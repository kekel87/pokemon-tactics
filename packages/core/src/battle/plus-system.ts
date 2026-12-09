import { Category } from "../enums/category";
import type { BattleState } from "../types/battle-state";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";
import { hasLivingAllyWithin } from "./ally-search";
import { effectiveAbilityId } from "./effective-ability";

const PLUS_MULTIPLIER = 1.5;
const PLUS_PARTNER_RADIUS = 2;
const PLUS_PARTNER_ABILITIES: ReadonlySet<string> = new Set(["plus", "minus"]);

/**
 * Plus and Minus (identical effects): the holder's special moves deal ×1.5 while a living ally with Plus or Minus stands within the
 * Magné-Contrôle radius (Manhattan r2), the grid's "partner on the field". Canon boosts the Sp. Atk
 * stat; applied after the roll like Garde Amie, because the damage calc has no `state`.
 */
export function plusMultiplier(
  state: BattleState,
  attacker: PokemonInstance,
  move: MoveDefinition,
): number {
  if (
    move.category !== Category.Special ||
    !PLUS_PARTNER_ABILITIES.has(effectiveAbilityId(attacker) ?? "")
  ) {
    return 1;
  }
  return hasLivingAllyWithin(state, attacker, PLUS_PARTNER_RADIUS, (abilityId) =>
    PLUS_PARTNER_ABILITIES.has(abilityId),
  )
    ? PLUS_MULTIPLIER
    : 1;
}
