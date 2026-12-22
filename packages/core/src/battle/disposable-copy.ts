import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * A copy an ability hook can write to while the engine only asks what it would do: everything the
 * immunity hooks touch (HP, stages, movement, statuses) is detached from the real Pokémon.
 */
export function disposableCopy(pokemon: PokemonInstance): PokemonInstance {
  return {
    ...pokemon,
    statStages: { ...pokemon.statStages },
    derivedStats: { ...pokemon.derivedStats },
    statusEffects: pokemon.statusEffects.map((status) => ({ ...status })),
    volatileStatuses: pokemon.volatileStatuses.map((status) => ({ ...status })),
  };
}
