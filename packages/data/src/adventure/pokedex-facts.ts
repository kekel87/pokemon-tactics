import { POKEMON_INDEX } from "../loaders/reference-index";

/** Ce que la fiche du Pokédex dit d'une espèce, en plus de son nom et de ses types. */
export interface PokedexFacts {
  readonly generation: number;
  /** En mètres. */
  readonly height: number;
  /** En kilos. */
  readonly weight: number;
}

export function pokedexFacts(species: string): PokedexFacts {
  const entry = POKEMON_INDEX.get(species);
  if (entry === undefined) {
    throw new Error(`Unknown species: ${species}`);
  }
  const { generation, height, weight } = entry;
  return { generation, height, weight };
}

let nextStages: Map<string, string[]> | null = null;

function evolutionsOf(species: string): readonly string[] {
  if (nextStages === null) {
    nextStages = new Map();
    for (const { id, speciesId, evolvesFrom } of POKEMON_INDEX.values()) {
      if (id === speciesId && evolvesFrom !== null) {
        nextStages.set(evolvesFrom, [...(nextStages.get(evolvesFrom) ?? []), id]);
      }
    }
  }
  return nextStages.get(species) ?? [];
}

/** La famille d'une espèce, un groupe par stade : une évolution à branches en a plusieurs au même stade. */
export function evolutionFamily(species: string): readonly (readonly string[])[] {
  let first = species;
  for (let previous = first; ; first = previous) {
    const before = POKEMON_INDEX.get(first)?.evolvesFrom ?? null;
    if (before === null) {
      break;
    }
    previous = before;
  }
  const stages: string[][] = [];
  for (let stage = [first]; stage.length > 0; stage = stage.flatMap(evolutionsOf)) {
    stages.push(stage);
  }
  return stages;
}
