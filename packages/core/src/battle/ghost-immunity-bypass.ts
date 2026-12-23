import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Clairvoyance (foresight) was used on this mon. */
export function isIdentified(pokemon: PokemonInstance): boolean {
  return pokemon.volatileStatuses.some((volatile) => volatile.type === StatusType.Identified);
}

const GHOST_REACHING_ABILITIES: ReadonlySet<string> = new Set(["scrappy", "minds-eye"]);

/** Normal and Fighting moves reach a Ghost: Querelleur or Œil Révélateur on the attacker, or an identified target. */
export function bypassesGhostImmunity(
  attackerAbilityId: string | undefined,
  defender: PokemonInstance,
): boolean {
  return GHOST_REACHING_ABILITIES.has(attackerAbilityId ?? "") || isIdentified(defender);
}
