import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { effectiveAbilityId } from "./effective-ability";

type AbilityTest = (abilityId: string, ally: PokemonInstance) => boolean;

/**
 * How many living allies of `pokemon` (same player, not itself) within Manhattan `radius` have an
 * ability accepted by `hasAbility`. Shared by the ally-aura abilities, whose boosts add up.
 */
export function countLivingAlliesWithin(
  state: BattleState,
  pokemon: PokemonInstance,
  radius: number,
  hasAbility: AbilityTest,
): number {
  return [...state.pokemon.values()].filter(
    (ally) =>
      ally.id !== pokemon.id &&
      ally.playerId === pokemon.playerId &&
      ally.currentHp > 0 &&
      manhattanDistance(ally.position, pokemon.position) <= radius &&
      hasAbility(effectiveAbilityId(ally) ?? "", ally),
  ).length;
}

export function hasLivingAllyWithin(
  state: BattleState,
  pokemon: PokemonInstance,
  radius: number,
  hasAbility: AbilityTest,
): boolean {
  return countLivingAlliesWithin(state, pokemon, radius, hasAbility) > 0;
}
