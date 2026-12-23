import { getSpeciesId } from "@pokemon-tactic/data";

/** Sound id of a Pokémon's cry: the bundle carries one per species, its forms share it. */
export function cryId(pokemonId: string): string {
  return `cry:${getSpeciesId(pokemonId)}`;
}
