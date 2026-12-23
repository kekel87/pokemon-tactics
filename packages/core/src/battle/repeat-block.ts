import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Lune Rouge, Marteau Mastoc: never two turns in a row. A turn without it frees it again. */
export function isRepeatBlocked(pokemon: PokemonInstance, move: MoveDefinition): boolean {
  return move.flags?.cantusetwice === true && pokemon.previousTurnMoveId === move.id;
}
