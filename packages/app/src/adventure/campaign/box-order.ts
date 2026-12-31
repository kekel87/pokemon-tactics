import {
  getPokemonName,
  getSpeciesId,
  getTypeName,
  loadData,
  pokedexFacts,
} from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import { buildSearchText, matchesSearch } from "../../team/search-index";
import type { OwnedPokemon } from "./adventure-save";

export const BoxSort = {
  /** Le dernier rangé en tête. */
  Recent: "recent",
  Number: "number",
  Level: "level",
  Name: "name",
} as const;
export type BoxSort = (typeof BoxSort)[keyof typeof BoxSort];

/** Ce que le joueur cherche au PC ; vide, tout s'affiche. */
export interface BoxSearch {
  sort: BoxSort;
  query: string;
  /** L'un de ces types suffit. */
  readonly types: Set<string>;
  generation: number | null;
}

export interface StoredPokemon {
  readonly pokemon: OwnedPokemon;
  /** Son rang dans la sauvegarde, que le tri ne change pas. */
  readonly index: number;
  readonly dexNumber: number;
  readonly generation: number;
  readonly types: readonly string[];
}

/** Tout le PC, avec ce qui sert à le trier et à le filtrer. */
export function storedPokemon(box: readonly OwnedPokemon[]): readonly StoredPokemon[] {
  const species = new Map(loadData().pokemon.map((entry) => [entry.id, entry]));
  return box.map((pokemon, index) => {
    const entry = species.get(pokemon.species);
    return {
      pokemon,
      index,
      dexNumber: entry?.dexNumber ?? 0,
      generation: pokedexFacts(getSpeciesId(pokemon.species)).generation,
      types: entry?.types ?? [],
    };
  });
}

/** Ceux que le joueur cherche, dans l'ordre demandé, sans toucher à leur rang dans la sauvegarde. */
export function searchBox(
  stored: readonly StoredPokemon[],
  { sort, query, types, generation }: BoxSearch,
): readonly StoredPokemon[] {
  const language = getLanguage();
  const nameOf = ({ pokemon }: StoredPokemon): string => getPokemonName(pokemon.species, language);
  const orders: Readonly<Record<BoxSort, (a: StoredPokemon, b: StoredPokemon) => number>> = {
    [BoxSort.Recent]: (a, b) => b.index - a.index,
    [BoxSort.Number]: (a, b) => a.dexNumber - b.dexNumber,
    [BoxSort.Level]: (a, b) => b.pokemon.level - a.pokemon.level || a.dexNumber - b.dexNumber,
    [BoxSort.Name]: (a, b) => nameOf(a).localeCompare(nameOf(b), language),
  };
  return stored
    .filter(
      (entry) =>
        (generation === null || entry.generation === generation) &&
        (types.size === 0 || entry.types.some((type) => types.has(type))) &&
        matchesSearch(
          buildSearchText(
            nameOf(entry),
            entry.pokemon.nickname ?? "",
            getPokemonName(entry.pokemon.species, "en"),
            ...entry.types.map((type) => getTypeName(type, language)),
          ),
          query,
        ),
    )
    .sort(orders[sort]);
}
