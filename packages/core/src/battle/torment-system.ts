import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";

/**
 * Tourmente (torment): the move of the mon's previous turn can't be picked again. A turn without a
 * move lifts it, so a Choice holder is never stuck for good. A move already under way goes on.
 */
export function isTormentBlocked(pokemon: PokemonInstance, moveId: string): boolean {
  return (
    pokemon.previousTurnMoveId === moveId &&
    pokemon.chargingMove?.moveId !== moveId &&
    pokemon.lockInMoveId !== moveId &&
    pokemon.volatileStatuses.some((volatile) => volatile.type === StatusType.Tormented)
  );
}
