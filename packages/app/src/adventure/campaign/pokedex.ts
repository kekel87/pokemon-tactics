import { getSpeciesId, loadData } from "@pokemon-tactic/data";
import { type AdventureSave, KANTO_POKEDEX_SIZE } from "./adventure-save";

export const PokedexStatus = {
  Unknown: "unknown",
  Seen: "seen",
  Caught: "caught",
} as const;
export type PokedexStatus = (typeof PokedexStatus)[keyof typeof PokedexStatus];

export interface PokedexEntry {
  dexNumber: number;
  species: string;
  status: PokedexStatus;
}

/** Les 151 entrées du Pokédex de Kanto, dans l'ordre des numéros (plan 309) ; une forme compte pour son espèce. */
export function kantoPokedex(save: AdventureSave): PokedexEntry[] {
  const seen = new Set(save.seen.map(getSpeciesId));
  const caught = new Set(save.caught.map(getSpeciesId));
  const statusOf = (species: string): PokedexStatus => {
    if (caught.has(species)) {
      return PokedexStatus.Caught;
    }
    return seen.has(species) ? PokedexStatus.Seen : PokedexStatus.Unknown;
  };
  return loadData()
    .pokemon.flatMap(({ id, dexNumber }) =>
      dexNumber !== undefined && dexNumber <= KANTO_POKEDEX_SIZE && getSpeciesId(id) === id
        ? [{ dexNumber, species: id, status: statusOf(id) }]
        : [],
    )
    .sort((a, b) => a.dexNumber - b.dexNumber);
}
