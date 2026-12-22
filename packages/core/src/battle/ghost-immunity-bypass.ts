import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Clairvoyance (foresight) was used on this mon. */
export function isIdentified(pokemon: PokemonInstance): boolean {
  return pokemon.volatileStatuses.some((volatile) => volatile.type === StatusType.Identified);
}

/** Normal and Fighting moves reach a Ghost: Querelleur (scrappy) on the attacker, or an identified target. */
export function bypassesGhostImmunity(
  attackerAbilityId: string | undefined,
  defender: PokemonInstance,
): boolean {
  return attackerAbilityId === "scrappy" || isIdentified(defender);
}
