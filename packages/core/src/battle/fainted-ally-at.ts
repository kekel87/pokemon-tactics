import type { BattleState } from "../types/battle-state";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { Position } from "../types/position";
import { isSamePosition } from "../utils/is-same-position";
import { isFallen } from "./fighters";

/** The ally Second Souffle can raise on that tile: knocked out, with nobody standing over it. */
export function faintedAllyAt(
  state: BattleState,
  caster: PokemonInstance,
  tile: Position,
): PokemonInstance | undefined {
  const occupants = [...state.pokemon.values()].filter((pokemon) =>
    isSamePosition(pokemon.position, tile),
  );
  return occupants.some((pokemon) => pokemon.currentHp > 0)
    ? undefined
    : occupants.find((pokemon) => pokemon.playerId === caster.playerId && isFallen(state, pokemon));
}
