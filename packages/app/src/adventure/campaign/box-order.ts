import { getTypeName, loadData } from "@pokemon-tactic/data";
import { getLanguage } from "../../i18n";
import type { OwnedPokemon } from "./adventure-save";

export const BoxSort = {
  /** L'ordre où le joueur les a rangés ; un nouveau venu est au bout. */
  Own: "own",
  Number: "number",
  Level: "level",
  Type: "type",
} as const;
export type BoxSort = (typeof BoxSort)[keyof typeof BoxSort];

/** Une boîte tient à l'écran sans défiler. */
export const BOX_SIZE = 30;

export interface StoredPokemon {
  readonly pokemon: OwnedPokemon;
  /** Son rang dans la sauvegarde, que le tri ne change pas. */
  readonly index: number;
}

/** Le PC dans l'ordre demandé, sans toucher à son rangement. */
export function sortedBox(box: readonly OwnedPokemon[], sort: BoxSort): readonly StoredPokemon[] {
  const stored = box.map((pokemon, index) => ({ pokemon, index }));
  if (sort === BoxSort.Own) {
    return stored;
  }
  const species = new Map(loadData().pokemon.map((entry) => [entry.id, entry]));
  const numberOf = ({ pokemon }: StoredPokemon): number =>
    species.get(pokemon.species)?.dexNumber ?? 0;
  const typeOf = ({ pokemon }: StoredPokemon): string => {
    const type = species.get(pokemon.species)?.types[0];
    return type === undefined ? "" : getTypeName(type, getLanguage());
  };
  return stored.sort((a, b) => {
    const first =
      sort === BoxSort.Level
        ? b.pokemon.level - a.pokemon.level
        : sort === BoxSort.Type
          ? typeOf(a).localeCompare(typeOf(b), getLanguage())
          : 0;
    return first || numberOf(a) - numberOf(b);
  });
}
