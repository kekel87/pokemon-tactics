import type { BattleState } from "../types/battle-state";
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

/**
 * The board with copies in place of every Pokémon, `mons` standing in for theirs: a reaction that
 * reaches beyond the two fighters (Effilochage, Expul'Sable, Dépôt Toxique, Semencier) writes here.
 */
export function disposableState(state: BattleState, mons: readonly PokemonInstance[]): BattleState {
  const pokemon = new Map(
    [...state.pokemon].map(([id, mon]) => [id, disposableCopy(mon)] as const),
  );
  for (const mon of mons) {
    pokemon.set(mon.id, mon);
  }
  return {
    ...state,
    pokemon,
    fieldTerrains: [...state.fieldTerrains],
    entryHazards: state.entryHazards.map((cell) => ({ ...cell })),
  };
}
