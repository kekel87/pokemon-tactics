import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import { manhattanDistance } from "../utils/manhattan-distance";
import { effectiveAbilityId } from "./effective-ability";

/**
 * True if a living ally of `pokemon` (same player, not itself) within Manhattan `radius` has an ability
 * accepted by `hasAbility`. Shared by the ally-aura abilities.
 */
export function hasLivingAllyWithin(
  state: BattleState,
  pokemon: PokemonInstance,
  radius: number,
  hasAbility: (abilityId: string, ally: PokemonInstance) => boolean,
): boolean {
  for (const ally of state.pokemon.values()) {
    if (
      ally.id !== pokemon.id &&
      ally.playerId === pokemon.playerId &&
      ally.currentHp > 0 &&
      manhattanDistance(ally.position, pokemon.position) <= radius &&
      hasAbility(effectiveAbilityId(ally) ?? "", ally)
    ) {
      return true;
    }
  }
  return false;
}
