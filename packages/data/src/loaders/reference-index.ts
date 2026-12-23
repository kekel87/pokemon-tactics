import pokemonReference from "../../reference/pokemon.json" with { type: "json" };
import type { ReferencePokemon, ReferencePokemonForm } from "./reference-types";

/** A species or one of its forms, both readable the same way: what a form does not say, its species says. */
export interface IndexedPokemon extends Omit<ReferencePokemon, "forms"> {
  /** The species itself, or the one a form belongs to (`rotom-wash` → `rotom`). */
  speciesId: string;
  /** Showdown's English name: `Rotom-Wash` for a form. */
  showdownName: string;
  /** Known for forms only: a species is read through the `evolvesFrom` of what follows it. */
  evolvesTo: readonly string[];
}

export type PokemonIndex = ReadonlyMap<string, IndexedPokemon>;

function indexForm(species: ReferencePokemon, form: ReferencePokemonForm): IndexedPokemon {
  const { forms: _forms, ...speciesData } = species;
  return {
    ...speciesData,
    id: form.id,
    types: form.types,
    baseStats: form.baseStats,
    abilities: form.abilities,
    height: form.height,
    weight: form.weight,
    names: form.names ?? species.names,
    genderRatio: form.genderRatio ?? species.genderRatio,
    learnset: form.learnset ?? species.learnset,
    evolvesFrom: form.evolvesFrom ?? null,
    evolvesTo: form.evolvesTo ?? [],
    speciesId: species.id,
    showdownName: `${species.names.en}-${form.formName}`,
  };
}

export function indexReference(reference: readonly ReferencePokemon[]): PokemonIndex {
  const index = new Map<string, IndexedPokemon>();
  for (const species of reference) {
    const { forms = [], ...speciesData } = species;
    index.set(species.id, {
      ...speciesData,
      speciesId: species.id,
      showdownName: species.names.en,
      evolvesTo: [],
    });
    for (const form of forms) {
      index.set(form.id, indexForm(species, form));
    }
  }
  return index;
}

/** Every species and form of `reference/pokemon.json`, by id. */
export const POKEMON_INDEX: PokemonIndex = indexReference(
  pokemonReference as unknown as readonly ReferencePokemon[],
);

/** The species a definition belongs to: `rotom-wash` → `rotom`, any other id → itself. */
export function getSpeciesId(definitionId: string): string {
  return POKEMON_INDEX.get(definitionId)?.speciesId ?? definitionId;
}

/** Ids of the Pokémon that evolve into one of those `isCounted` keeps. */
export function collectPreEvolutionIds(
  isCounted: (pokemonId: string) => boolean,
): ReadonlySet<string> {
  const preEvolutionIds = new Set<string>();
  for (const pokemon of POKEMON_INDEX.values()) {
    if (pokemon.evolvesFrom !== null && isCounted(pokemon.id)) {
      preEvolutionIds.add(pokemon.evolvesFrom);
    }
    if (pokemon.evolvesTo.some(isCounted)) {
      preEvolutionIds.add(pokemon.id);
    }
  }
  return preEvolutionIds;
}
