import { getSpeciesId, isMegaForm } from "@pokemon-tactic/data";

/**
 * Sound id of a Pokémon's cry: one per species, shared by its forms, and one per Mega, in the same
 * file as its species' (`build-audio.ts`): a battle that has the one can play the other.
 */
export function cryId(pokemonId: string): string {
  return `cry:${isMegaForm(pokemonId) ? pokemonId : getSpeciesId(pokemonId)}`;
}
