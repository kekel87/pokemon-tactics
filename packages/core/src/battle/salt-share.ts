import { PokemonType } from "../enums/pokemon-type";
import { StatusType } from "../enums/status-type";
import type { PokemonInstance } from "../types/pokemon-instance";

/** Salaison (salt-cure): share of its max HP a salted mon loses each turn (Pokémon Champions values). */
export function saltShare(types: readonly PokemonType[]): number {
  return types.includes(PokemonType.Water) || types.includes(PokemonType.Steel) ? 1 / 8 : 1 / 16;
}

export function isSaltedBy(pokemon: PokemonInstance, casterId: string): boolean {
  return pokemon.volatileStatuses.some(
    ({ type, sourceId }) => type === StatusType.Salted && sourceId === casterId,
  );
}
