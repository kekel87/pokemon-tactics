import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";

export const EXPOSED_DAMAGE_MULTIPLIER = 2;

/** Charge Glaive (glaive-rush) left this mon open: every blow lands, and hits twice as hard. */
export function isExposed(pokemon: PokemonInstance): boolean {
  return pokemon.volatileStatuses.some(({ type }) => type === StatusType.Exposed);
}
