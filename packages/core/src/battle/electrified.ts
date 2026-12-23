import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

export function isElectrified(pokemon: PokemonInstance): boolean {
  return pokemon.volatileStatuses.some(({ type }) => type === StatusType.Electrified);
}

/** Électrisation (electrify): the last word on the type of the holder's moves, whatever changed it. */
export function withElectrifiedType(
  pokemon: PokemonInstance,
  move: MoveDefinition,
): MoveDefinition {
  return isElectrified(pokemon) ? { ...move, type: PokemonType.Electric } : move;
}
