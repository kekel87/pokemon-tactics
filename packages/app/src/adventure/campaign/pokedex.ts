import { getSpeciesId, loadData } from "@pokemon-tactic/data";
import { regionOf } from "../story/regions";
import type { AdventureSave } from "./adventure-save";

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

/** Le Pokédex de la région en cours, dans l'ordre des numéros (plans 309 et 322) ; une forme compte pour son espèce. */
export function regionPokedex(save: AdventureSave): PokedexEntry[] {
  const { lastDexNumber } = regionOf(save);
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
      dexNumber !== undefined && dexNumber <= lastDexNumber && getSpeciesId(id) === id
        ? [{ dexNumber, species: id, status: statusOf(id) }]
        : [],
    )
    .sort((a, b) => a.dexNumber - b.dexNumber);
}
