import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * The Pokémon of a battle, without the trainers of Aventure (plan 255). Whatever a talent does to those
 * around its holder goes through here: a trainer is neither trapped, copied, measured nor intimidated.
 */
export function fightersOf(state: Pick<BattleState, "pokemon">): PokemonInstance[] {
  return [...state.pokemon.values()].filter((pokemon) => pokemon.isTrainer !== true);
}

/** Knocked out, not gone: a captured Pokémon left the battle unhurt, and a stunned trainer is no Pokémon. */
export function isFallen(state: BattleState, pokemon: PokemonInstance): boolean {
  return (
    pokemon.currentHp <= 0 &&
    pokemon.isTrainer !== true &&
    state.adventure?.capturedIds.includes(pokemon.id) !== true
  );
}
