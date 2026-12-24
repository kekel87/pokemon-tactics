import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";
import type { AbilityHandlerRegistry } from "./ability-handler-registry";
import { isExposed } from "./exposed";

/** Annule Garde, on either side: nothing misses. */
export function neverMisses(
  registry: AbilityHandlerRegistry | undefined,
  attacker: PokemonInstance,
  defender: PokemonInstance,
): boolean {
  return [attacker, defender].some(
    (mon) => registry?.getForPokemon(mon)?.onAccuracyOverride?.() === true,
  );
}

/** Whether each hit of a move that rolls its accuracy hit by hit is sure to touch this target. */
export function isSureToBeHit(
  registry: AbilityHandlerRegistry | undefined,
  attacker: PokemonInstance,
  defender: PokemonInstance,
): boolean {
  return (
    neverMisses(registry, attacker, defender) ||
    isExposed(defender) ||
    defender.volatileStatuses.some(({ type }) => type === StatusType.Telekinesis)
  );
}
