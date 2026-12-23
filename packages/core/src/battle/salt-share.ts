import { PokemonType } from "../enums/pokemon-type";

/** Salaison (salt-cure): share of its max HP a salted mon loses each turn (Pokémon Champions values). */
export function saltShare(types: readonly PokemonType[]): number {
  return types.includes(PokemonType.Water) || types.includes(PokemonType.Steel) ? 1 / 8 : 1 / 16;
}
