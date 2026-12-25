import { StatusType } from "../enums/status-type";
import type { MoveDefinition } from "../types/move-definition";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Exécu-Son (throat-chop) on `pokemon` keeps it from using that sound move, even called by another. */
export function isSilenced(pokemon: PokemonInstance, move: MoveDefinition): boolean {
  return (
    move.flags?.sound === true &&
    pokemon.volatileStatuses.some(({ type }) => type === StatusType.SoundBlocked)
  );
}
