import { getSpeciesId, loadData, pokedexFacts } from "@pokemon-tactic/data";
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
  generation: number;
  status: PokedexStatus;
}

export const PokedexFilter = {
  All: "all",
  Missing: "missing",
  Caught: "caught",
} as const;
export type PokedexFilter = (typeof PokedexFilter)[keyof typeof PokedexFilter];

/** Toutes les espèces du jeu, dans l'ordre des numéros ; une forme compte pour son espèce. */
export function nationalPokedex(save: AdventureSave): PokedexEntry[] {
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
      dexNumber !== undefined && getSpeciesId(id) === id
        ? [
            {
              dexNumber,
              species: id,
              generation: pokedexFacts(id).generation,
              status: statusOf(id),
            },
          ]
        : [],
    )
    .sort((a, b) => a.dexNumber - b.dexNumber);
}

export interface PokedexProgress {
  /** Vus, capturés compris. */
  readonly seen: number;
  readonly caught: number;
  readonly total: number;
}

export function pokedexProgress(entries: readonly PokedexEntry[]): PokedexProgress {
  return {
    seen: entries.filter(({ status }) => status !== PokedexStatus.Unknown).length,
    caught: entries.filter(({ status }) => status === PokedexStatus.Caught).length,
    total: entries.length,
  };
}

export function matchesFilter({ status }: PokedexEntry, filter: PokedexFilter): boolean {
  switch (filter) {
    case PokedexFilter.All:
      return true;
    case PokedexFilter.Missing:
      return status !== PokedexStatus.Caught;
    case PokedexFilter.Caught:
      return status === PokedexStatus.Caught;
  }
}

/** Combien de fois le joueur en a capturé un, et combien l'accompagnent ou attendent au PC. */
export function catchRecord(
  { catches = {}, team, box }: AdventureSave,
  species: string,
): { readonly caught: number; readonly owned: number } {
  return {
    caught: catches[species] ?? 0,
    owned: [...team, ...box].filter((pokemon) => getSpeciesId(pokemon.species) === species).length,
  };
}
